// Input consists of one launch plus the two LRU stacks on each side
// of the launch. Replay every 128 B line using a timestamp queue.
// This does not share the linked-list, SIMD or ranking implementations.
#include <algorithm>
#include <cassert>
#include <cstdint>
#include <cstdio>
#include <vector>
#include <array>
#include <cstdlib>
using namespace std;
using W=uint32_t;
using T=uint64_t;
using V=vector<W>;
template<class D>vector<D> input(W n){
    vector<D> a(n);
    if (n)assert(fread(a.data(),sizeof(D),n,stdin)==n);
    return a;
}
struct Bank{
    W c,start=0,size=0;
    V last,history;
    Bank(W cap,W positions):c(2*cap),last(positions+1) {history.reserve(positions+c);}
    bool touch(W id){
        auto& prior=last.at(id);
        bool hit=prior!=0;
        if(!c)return false;
        if(!hit && size==c){
            while(last.at(history.at(start))!=start+1)++start;
            last[history[start++]]=0;
            --size;
        }
        history.push_back(id);
        prior=(W)history.size();
        size+=!hit;
        return hit;
    }
    void load(const V& a){
        for(auto it=a.rbegin();it!=a.rend();++it){
            assert(*it>0&&*it<last.size()/2+1);
            assert(!touch(2*(*it)-1));assert(!touch(2*(*it)));
        }
        assert(size==2*a.size());
    }
    void verify(const V& a){
        W count=0;
        assert(size==2*a.size());
        for(W j=history.size();j>0;--j){
            W k=history[j-1];
            if(last.at(k)==j){
                assert(k==2*a.at(count/2)-count%2);
                ++count;
            }
        }
        assert(count==size);
    }
};
int main(int argc,char**argv){
    assert(argc==6);
    W n=atoi(argv[1]),a=atoi(argv[2]),ways=atoi(argv[3]),group=atoi(argv[4]),half=atoi(argv[5]);
    assert(n>0&&n<=32768&&a>0&&a<=3&&ways<=1048576&&group<=1&&half<=1);
    W m=4*n*(a+1);
    const auto z=input<W>(4);
    array<Bank,2> bank{Bank(ways,4*m),Bank(ways,4*m)};
    for(W i=0;i<2;++i)bank[i].load(input<W>(z[i]));
    const auto clock=input<W>(m),log=input<W>(m);
    const auto bits=input<unsigned char>(m);
    vector<int> block(n,-1);
    V visits(m),pattern(8);
    T queue=0,dram=0,charged=0,tagHits=0,tagMisses=0;
    for(W i=0;i<m;++i){
        W w=log[i],sm=w%256,lane=(w/256)%4,op=(w/1024)%4,b=w/4096;
        assert(b<n&&op<=a&&sm<148&&(!i||clock[i]>=clock[i-1]));
        if(block.at(b)<0)block[b]=sm;
        assert((W)block[b]==sm);
        W source=group?(sm>=74):sm%2;
        W packet=((4*b+lane)*(a+1))+op;
        assert(++visits.at(packet)==1);
        W cold=0,required=0;
        for(W j=0;j<4;++j){
            W owner=j/2,k=4*packet+j+1;
            bool missed=!bank[owner].touch(k);
            for(W t=0;t<2;++t)if(t!=owner&&t==source&&op<a)bank[t].touch(k);
            if(missed){cold|=1u<<owner;++required;}
            if(op<a){tagHits+=!missed;tagMisses+=missed;}
        }
        assert(required==2*W(cold%2+cold/2)&&bits[i]==cold);
        ++pattern[cold+(op==a?4:0)];
        W lines=op==a?4:half?required:cold?4:0;
        queue=max(queue,T(clock[i])*1077046875)+4*12179808;
        if(lines){
            charged+=lines;
            dram=max(dram,queue)+lines*36512500;
        }
    }
    for(W i=0;i<2;++i)bank[i].verify(input<W>(z[2+i]));
    assert(fgetc(stdin)==EOF);
    for(auto x:pattern)printf("%u ",x);
    for(T x:{queue,dram,charged/2,tagHits,tagMisses})printf("%llu ",(unsigned long long)x);
    printf("\n");
}
