// 8x80 tokens, 896 experts, 16 distinct slots, ordered by (token, slot).
// Logical payload is 3584 E4M3 bytes + 112 UE8M0 bytes, aligned to 16 B.
// Launch in order. Inputs/routing stay immutable through the final combine.
// These are reference kernels. The Lean proof covers the algorithm, not CUDA lowering.
#include <cuda_runtime.h>
#include <cuda_fp8.h>

using U8 = unsigned char;
using U16 = unsigned short;
constexpr int N = 640, K = 16, H = 3584;
constexpr int Packs = (H + H/32) / 16, Cap = 96;
static_assert(Packs * 16 == 3696);
struct Tile { int e, offset, valid, width; };

// One target per launch. grid=640, block=128. src contains eight readable
// pointers (peer mappings or a local simulation). No copy for a local token.
// buf belongs to THIS destination. An external barrier protects the source
// epoch from reuse until all readers are done. Remote metadata is not counted.
extern "C" __global__ void stage(int dst, const U16* ids, const uint4* const* src,
                                  uint4* buf, int* flags) {
    int t = blockIdx.x, i = threadIdx.x;
    __shared__ int needed;
    if (i == 0) {
        int any = 0;
        for (int j = 0; j < K; ++j) any |= (ids[t*K+j] / 112 == dst);
        needed = any && (t/80 != dst);
        flags[t] = needed;
    }
    __syncthreads();
    if (!needed) return;
    const uint4* from = src[t/80] + (t%80)*Packs;
    for (int p = i; p < Packs; p += blockDim.x) buf[t*Packs+p] = from[p];
}

// Launch exactly one warp per local expert, with base = 112*dst, grid=112.
// For single-GPU emulation, base=0 and grid=896. Zero *ntiles first.
// slots needs E*N integers and tiles needs E*ceil(N/96) entries.
// Expert ids must be in range and distinct within a token.
extern "C" __global__ void make_tiles(int base, const U16* ids, int* slots,
                                       Tile* tiles, int* ntiles) {
    int e = blockIdx.x + base, lane = threadIdx.x, n = 0;
    for (int i = 0; i < N*K; i += 32) {
        unsigned hits = __ballot_sync(0xffffffffu, ids[i+lane] == e);
        if ((hits >> lane) & 1u)
            slots[e*N+n+__popc(hits & ((1u<<lane)-1u))] = i+lane;
        n += __popc(hits);
    }
    if (lane == 0 && n) {
        int first = atomicAdd(ntiles, (n+Cap-1)/Cap);
        for (int i = 0; i < n; i += Cap) {
            int valid = min(n-i, Cap);
            tiles[first++] = {e, i, valid, 16*((valid+15)/16)};
        }
    }
}

// Straightforward numerical reference, NOT a tensor-core kernel.
// Each packed MXFP4 matrix is row-major. Each row has d/2 E2M1 bytes
// followed by d/32 UE8M0 bytes. Even indices use the low nibble.
// Assumes finite normal scales, finite input values and no FP32 overflow.
__device__ float w4(const U8* w, int d, int k) {
    int q = (w[k/2] >> (4*(k&1))) & 15;
    const float v[8] = {0.f,.5f,1.f,1.5f,2.f,3.f,4.f,6.f};
    return (q&8 ? -1.f : 1.f) * v[q&7] * exp2f(float(w[d/2+k/32])-127.f);
}
__device__ float x8(const U8* x, int k) {
    __nv_fp8_e4m3 v;
    v.__x = x[k];
    return float(v) * exp2f(float(x[H+k/32])-127.f);
}

// Optional arithmetic path. All outputs except padding are written by
// original route index. block.x=128, grid=(ntiles,96,ceil(out_dim/128)).
// d=3584, m=3072 for full shapes. For the numerical smoke test d=m=32.
// gate/up and down tables are indexed by global expert. buf is the local
// destination cache. For emulation buf[dst] indexes the emulated rank.
// The intermediate and result use FP32, with no intermediate requantization.
extern "C" __global__ void project(int d, int m, const Tile* tiles, const int* slots,
             const uint4* const* src, const uint4* const* buf, const U8* const* gu,
             float alpha, float beta, float* mid) {
    Tile z = tiles[blockIdx.x];
    int i = blockIdx.y, j = blockIdx.z*blockDim.x+threadIdx.x;
    if (i >= z.valid || j >= m) return;
    int route = slots[z.e*N+z.offset+i], t = route/K, dst = z.e/112;
    const uint4* p = t/80 == dst ? src[dst]+(t%80)*Packs : buf[dst]+t*Packs;
    const U8* x = reinterpret_cast<const U8*>(p);
    int step = d/2+d/32;
    const U8* g = gu[z.e]+j*step;
    const U8* u = g + m*step;
    float a = 0.f, b = 0.f;
    for (int k=0; k<d; ++k) {
        float v = x8(x,k);
        a = fmaf(v,w4(g,d,k),a);
        b = fmaf(v,w4(u,d,k),b);
    }
    float left = alpha*tanhf(a/alpha)/(1.f+expf(-a));
    float right = beta > 0 ? beta*tanhf(b/beta) : b;
    mid[route*m+j] = left * right;
}

extern "C" __global__ void down(int d, int m, const Tile* tiles, const int* slots,
                    const float* mid, const U8* const* weights, float* contributions) {
    Tile z = tiles[blockIdx.x];
    int i = blockIdx.y, j = blockIdx.z*blockDim.x+threadIdx.x;
    if (i >= z.valid || j >= d) return;
    int route = slots[z.e*N+z.offset+i];
    const U8* w = weights[z.e] + j*(m/2+m/32);
    float acc = 0.f;
    for (int k=0; k<m; ++k) acc = fmaf(mid[route*m+k],w4(w,m,k),acc);
    contributions[route*d+j] = acc;
}

// Call on rows local to the source once all contributions are visible.
// grid=(number_of_local_tokens, ceil(d/128)), block=128.
// Single-device tests use all 640 tokens at once and start=0.
extern "C" __global__ void combine(int start, int d, const float* gate,
                                     const float* contributions, float* out) {
    int t = blockIdx.x+start, j = blockIdx.y*blockDim.x+threadIdx.x;
    if (j >= d) return;
    float acc = 0.f;
    for (int s=0; s<K; ++s) acc = fmaf(gate[t*K+s],contributions[(t*K+s)*d+j],acc);
    out[t*d+j] = acc;
}
