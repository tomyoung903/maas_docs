#!/usr/bin/env python3
"""One local GPU only. Build for the device's SM first. No model weights needed.

nvcc -arch=sm_103a -std=c++17 -O2 --cubin MegaMoE.cu -o demo.cubin
python3 check_cuda.py demo.cubin
Requires Linux, CUDA driver and NumPy. Accept only a trusted cubin.
"""
import ctypes as c
import sys
import numpy as np

drv = c.CDLL('libcuda.so.1')
ptr, u64, i32, f32 = c.c_void_p, c.c_uint64, c.c_int, c.c_float


def call(name, *args):
    status = getattr(drv, 'cu' + name)(*args)
    if status:
        s = c.c_char_p()
        drv.cuGetErrorName(status, c.byref(s))
        raise RuntimeError((name, status, s.value))


def upload(host):
    a = np.ascontiguousarray(host)
    p = u64()
    call('MemAlloc_v2', c.byref(p), c.c_size_t(a.nbytes))
    call('MemcpyHtoD_v2', p, ptr(a.ctypes.data), c.c_size_t(a.nbytes))
    return p


def download(p, shape, dtype):
    a = np.empty(shape, dtype=dtype)
    call('MemcpyDtoH_v2', ptr(a.ctypes.data), p, c.c_size_t(a.nbytes))
    return a


def launch(name, grid, block, *args):
    fn = ptr()
    call('ModuleGetFunction', c.byref(fn), module, name.encode())
    params = (ptr * len(args))(*(c.addressof(a) for a in args))
    call('LaunchKernel', fn, *grid, block, 1, 1, 0, ptr(), params, ptr())
    call('CtxSynchronize')


def pointers(p, stride, count):
    return upload(p.value + np.arange(count, dtype=np.uint64) * stride)


def setup():
    call('Init', 0)
    call('DeviceGet', c.byref(dev), 0)
    call('DevicePrimaryCtxRetain', c.byref(ctx), dev)
    call('CtxSetCurrent', ctx)
    call('ModuleLoad', c.byref(module), sys.argv[1].encode())
    name = c.create_string_buffer(256)
    call('DeviceGetName', name, 256, dev)
    print(name.value.decode())


dev, ctx, module = i32(), ptr(), ptr()

N, K, E, H, SIZE = 640, 16, 896, 3584, 3696


def schedule(ids, device_ids):
    slots = upload(np.full((E, N), -1, np.int32))
    tiles = upload(np.zeros((E*7, 4), np.int32))
    count = upload(np.zeros(1, np.int32))
    launch('make_tiles', (E, 1, 1), 32, i32(0), device_ids, slots, tiles, count)
    n = int(download(count, (1,), np.int32)[0])
    assert 0 < n <= E*7
    table = download(tiles, (n, 4), np.int32)
    order = download(slots, (E, N), np.int32)
    expected = []
    for e in range(E):
        idx = np.flatnonzero(ids.ravel() == e)
        np.testing.assert_array_equal(order[e, :len(idx)], idx)
        assert (order[e, len(idx):] == -1).all()
        for start in range(0, len(idx), 96):
            size = min(96, len(idx)-start)
            expected.append([e, start, size, ((size+15)//16)*16])
    assert sorted(table.tolist()) == expected
    print(f"routes={table[:,2].sum()} tiles={n} rows={table[:,3].sum()}")
    return slots, tiles, n


def staging(ids, device_ids, inputs):
    src = upload(inputs)
    sources = pointers(src, 80*SIZE, 8)
    buffers = upload(np.zeros((8, N, SIZE), np.uint8))
    targets = pointers(buffers, N*SIZE, 8)
    flags = upload(np.zeros(N, np.int32))
    total = 0
    for dst in range(8):
        buf = u64(buffers.value + dst*N*SIZE)
        launch('stage', (N, 1, 1), 128, i32(dst), device_ids, sources, buf, flags)
        mask = ((ids//112 == dst).any(axis=1) & (np.arange(N)//80 != dst))
        np.testing.assert_array_equal(download(flags, (N,), np.int32), mask)
        expected = np.where(mask[:, None], inputs, 0)
        np.testing.assert_array_equal(download(buf, (N, SIZE), np.uint8), expected)
        total += int(mask.sum())
    print(f"pulls={total} bytes={total*SIZE}")
    return sources, targets, total


def weights(rng, rows, cols):
    # MXFP4, logical row layout, separate per-block exponents
    codes = rng.integers(0, 16, (E, rows, cols), dtype=np.uint8)
    packed = codes[:, :, ::2] | (codes[:, :, 1::2] << 4)
    exp = rng.integers(-6, -3, (E, rows, cols//32), dtype=np.int16)
    buf = np.concatenate((packed, (exp+127).astype(np.uint8)), axis=2)
    lut = np.array([0., .5, 1., 1.5, 2., 3., 4., 6.])
    val = lut[codes & 7] * np.where(codes & 8, -1., 1.)
    ref = np.ldexp(val, np.repeat(exp, 32, axis=2))
    return pointers(upload(buf), buf.strides[0], E), ref


def arithmetic(rng, ids, slots, tiles, n, src, buf, x):
    # Dimensions reduced only for the arithmetic test. Keep every route.
    d = m = 32
    gu, gu_ref = weights(rng, 2*m, d)
    wd, wd_ref = weights(rng, d, m)
    gates = rng.uniform(0., .125, (N, K)).astype(np.float32)
    mid = upload(np.full((N, K, m), np.nan, np.float32))
    contrib = upload(np.full((N, K, d), np.nan, np.float32))
    out = upload(np.full((N, d), np.nan, np.float32))
    launch('project', (n, 96, 1), 128, i32(d), i32(m), tiles, slots, src, buf, gu,
           f32(2.), f32(3.), mid)
    launch('down', (n, 96, 1), 128, i32(d), i32(m), tiles, slots, mid, wd, contrib)
    launch('combine', (N, 1, 1), 128, i32(0), i32(d), upload(gates), contrib, out)
    ref = np.zeros((N, d), dtype=np.float64)
    for j in range(K):
        e = ids[:, j]
        a, b = np.split(np.einsum('ijk,ik->ij', gu_ref[e], x), 2, axis=1)
        hidden = (2*np.tanh(a/2)/(1+np.exp(-a))) * (3*np.tanh(b/3))
        ref += gates[:, j, None] * np.einsum('ijk,ik->ij', wd_ref[e], hidden)
    got = download(out, (N, d), np.float32)
    assert np.isfinite(got).all()
    np.testing.assert_allclose(got, ref, rtol=1e-5, atol=2e-6)
    print(f"d=m=32 outputs={got.size} max_abs_error={np.max(np.abs(got-ref)):.8g}")



def full_route(slots, src, buf, x):
    # Original d,m. One remote route with structured, exactly encoded weights.
    # t=0, slot=2, e=112. The cache already contains the full activation.
    d, m = 3584, 3072
    desc = upload(np.array([[112, 0, 1, 16]], np.int32))
    assert int(download(u64(slots.value + 112*N*4), (1,), np.int32)[0]) == 2

    def matrix(columns, width):
        # Even rows have a +1 coefficient, odd rows a -0.5 coefficient.
        idx = np.arange(len(columns))
        packed = np.zeros((len(idx), width//2+width//32), np.uint8)
        packed[:, width//2:] = 127
        packed[idx, columns//2] = np.where(idx%2, 9, 2) << (4*(columns%2))
        ptrs = np.zeros(E, np.uint64)
        ptrs[112] = upload(packed).value
        return upload(ptrs), np.where(idx%2, -.5, 1.)

    gu_cols = np.r_[np.arange(m), np.arange(m)+d-m]
    wd_cols = np.arange(d) % m
    gu, gu_sign = matrix(gu_cols, d)
    wd, wd_sign = matrix(wd_cols, m)
    mid = upload(np.full((3, m), np.nan, np.float32))
    dest = upload(np.full((3, d), np.nan, np.float32))
    launch('project', (1, 96, m//128), 128, i32(d), i32(m), desc, slots, src, buf,
           gu, f32(2.), f32(3.), mid)
    launch('down', (1, 96, d//128), 128, i32(d), i32(m), desc, slots, mid, wd, dest)
    a, b = np.split(gu_sign*x[gu_cols], 2)
    hidden = (2*np.tanh(a/2)/(1+np.exp(-a))) * (3*np.tanh(b/3))
    ref = wd_sign * hidden[wd_cols]
    result = download(dest, (3, d), np.float32)
    assert np.isnan(result[:2]).all() and np.isfinite(result[2]).all()
    np.testing.assert_allclose(result[2], ref, rtol=1e-5, atol=2e-6)
    print(f"d=3584 m=3072 one_route={d} max_abs_error={np.max(np.abs(result[2]-ref)):.8g}")


def check():
    rng = np.random.default_rng(314159)
    t, j = np.arange(N)[:, None], np.arange(K)[None, :]
    ids = (112*(j//2) + 2*(t//92) + j%2).astype(np.uint16)
    device_ids = upload(ids)
    slots, tiles, n = schedule(ids, device_ids)
    assert n == 112
    inputs = rng.integers(0, 256, (N, SIZE), dtype=np.uint8)
    # Exactly representable E4M3 values, plus an independent block exponent.
    codes = np.array([0, 48, 56, 64, 128, 176, 184, 192], dtype=np.uint8)
    values = np.array([0., .5, 1., 2., -0., -.5, -1., -2.])
    ix = rng.integers(0, len(codes), (N, 32))
    exp = rng.integers(-2, 1, N)
    inputs[:, :32] = codes[ix]
    inputs[:, H] = exp + 127
    more = np.random.default_rng(20261222)
    full_ix = more.integers(0, len(codes), H)
    full_ix[:32] = ix[0]
    full_exp = more.integers(-2, 1, H//32)
    full_exp[0] = exp[0]
    inputs[0, :H] = codes[full_ix]
    inputs[0, H:] = full_exp + 127
    src, buf, total = staging(ids, device_ids, inputs)
    assert total == 4480
    arithmetic(rng, ids, slots, tiles, n, src, buf, np.ldexp(values[ix], exp[:, None]))
    full_route(slots, src, buf, np.ldexp(values[full_ix], np.repeat(full_exp, 32)))
    # All tokens choose the first 16 experts on rank 0. Every active expert
    # now requires six full tiles and one partial tile. Other ranks are empty.
    skew = np.broadcast_to(j, (N, K)).astype(np.uint16)
    g = upload(skew)
    assert schedule(skew, g)[2] == 112
    assert staging(skew, g, inputs)[2] == 560
    print("PASS")


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit("usage: python3 check_cuda.py PATH_TO_TRUSTED_CUBIN")
    try:
        setup()
        check()
    finally:
        if module.value:
            call('ModuleUnload', module)
        if ctx.value:
            call('DevicePrimaryCtxRelease_v2', dev)
