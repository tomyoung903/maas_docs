// Launch with exactly 148 blocks of 128 threads. All counts are 512-byte packets.
// Each 16-byte input has an address-dependent check. The normal path of prepare
// issues only vector loads. diagnose separately records sampled SM identifiers.
using U = unsigned int;
__device__ __noinline__ U where_now(U condition) {
    U v;
    asm volatile("mov.u32 %0, %%smid;" : "=r"(v));
    return condition ? ~0u : v;
}
template <bool sample>
__device__ __forceinline__ void range(const uint4* __restrict__ src, U end,
                                      U* __restrict__ result) {
    const U who=blockIdx.x;
    const U t=threadIdx.x;
    const U lane=t%32;
    const U warp=t/32;
    U start=sample?where_now(0u):0;
    U mask=0;
    U count=0;
    #pragma unroll 1
    for(U p=who+148u*warp;p<end;p+=592u) {
        const U i=32u*p+lane;
        U a,b,c,d;
        asm volatile ("ld.global.cg.v4.u32 {%0,%1,%2,%3}, [%4];"
             : "=r"(a),"=r"(b),"=r"(c),"=r"(d) : "l"(src+i) : "memory");
        mask|=a^b^c^d^(i+0x5360a001u);
        ++count;
    }
    if (sample) {
        U last=where_now(mask);
        reinterpret_cast<uint4*>(result)[128u*who+t]=make_uint4(start,last,count,mask);
    } else if(mask) {
        atomicOr(result,mask);
    }
}

extern "C" __global__ __launch_bounds__(128)
void prepare(const uint4* __restrict__ x, U end, U* __restrict__ err) {
    range<false>(x,end,err);
}
extern "C" __global__ __launch_bounds__(128)
void diagnose(const uint4* __restrict__ x, U end, U* __restrict__ report) {
    range<true>(x,end,report);
}
