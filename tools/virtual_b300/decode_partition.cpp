// Exact, simultaneous replay over byte capacities. C++17.
// Usage: gzip -dc packets.bin | ./partition > intervals.tsv
// Each state owns a disjoint closed capacity interval. Split it only if
// a packet allocation needs another eviction for some but not all members.
// Reuse shared prefixes and undo list changes to visit the larger sibling.
// Stop a path before consuming any instruction that a changed completion
// might invalidate. A complete path must match every memory grant.
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cassert>
#include <algorithm>
#include <vector>
#include <utility>
using namespace std;
using U=uint32_t;
using L=uint64_t;
const L RATE=3996000ULL*2*960,KHZ=2032000,INF=~0ULL;
const U BYTES[4]={512,64,256,512};
struct Node{U left=0,right=0,cost=0,ready=0,dirty=0;};
struct Path{
    L low=512,high=INF,credit=0;
    U used=0,i=8,group=0,left=0,n=0,event=0,tick=0,service=0,due=0,end=0;
    U evicted=0,load=0,write=0,partial=0;
    U book(U t,U bytes){
        credit=max(credit,t*RATE)+bytes*KHZ;
        return (credit+RATE-1)/RATE;
    }
    void note(U n){
        if(n && n!=255)++partial;
    }
    void forget(U n){
        if(n && n!=255){assert(partial>0);--partial;}
    }
};
struct Saved{Path path;size_t undo;};
vector<U> a;
vector<Node> entry;
vector<pair<U,Node>> undo;
vector<Saved> todo;
Node& edit(U x){
    if(!todo.empty())undo.emplace_back(x,entry[x]);
    return entry[x];
}
void take(U k){
    U l=entry[k].left,r=entry[k].right;
    edit(l).right=r;edit(r).left=l;
}
void place(U k,U bytes,U t,U bits){
    U j=entry[0].left;
    edit(k)=Node{j,0,bytes,t,bits};
    edit(j).right=k;edit(0).left=k;
}
enum Verdict{OK=0,TIMING=1,READ=2,WRITE=3,INCOMPLETE=4};
Verdict walk(Path& s,L& work){
    const U g=a[2];
    while(s.group<g){
        if(s.left==0){
            assert(s.i+5<=a.size());
            s.event=a[s.i++];s.tick=a[s.i++];s.service=a[s.i++];s.due=a[s.i++];s.left=a[s.i++];
            s.end=s.service;
            assert(s.tick<s.service && s.service<=s.due && s.left>0 && s.i+s.left<=a.size());
        }
        while(s.left){
            ++work;
            U q=a[s.i],k=q>>10,mask=q>>2&255,bytes=BYTES[q&3],ready=0,bits=0;
            assert(k>0 && k<entry.size());
            if(entry[k].cost){
                auto e=entry[k];assert(e.cost==bytes);
                bits=e.dirty;ready=e.ready;
                if(!mask && bits!=0 && bits!=255)return READ;
                s.forget(bits);
                take(k);
            }else{
                while(s.used+bytes>s.low){
                    const L pivot=s.used+bytes;
                    if(pivot<=s.high){
                        Path sibling=s;sibling.low=pivot;
                        todo.push_back({sibling,undo.size()});
                        s.high=pivot-1;
                    }
                    U x=entry[0].right;
                    auto e=entry[x];
                    assert(x!=0 && x!=k && e.cost && e.cost<=s.used);
                    if(e.dirty){
                        if(e.dirty!=255)return WRITE;
                        s.end=max(s.end,s.book(max(e.ready,s.tick),e.cost));s.write+=e.cost;
                    }
                    s.used-=e.cost;
                    take(x);edit(x)=Node{};++s.evicted;
                }
                s.used+=bytes;
                if(!mask){ready=s.book(s.tick,bytes);s.load+=bytes;}
            }
            s.end=max(s.end,ready);
            if(mask)ready=max(ready,s.service);
            s.note(bits|mask);
            place(k,bytes,ready,bits|mask);
            ++s.n;++s.i;--s.left;
        }
        if(s.end!=s.due)return TIMING;
        ++s.group;
    }
    assert(s.i==a.size() && s.n==a[3]);
    return s.partial?INCOMPLETE:OK;
}
int main(){
    unsigned char b[4];
    while(fread(b,1,4,stdin)==4){
        a.push_back(U(b[0])|(U(b[1])<<8)|(U(b[2])<<16)|(U(b[3])<<24));
    }
    assert(a.size()==788036 && a[0]==0x31414c4d && a[1]==132644864 && a[2]==37601);
    assert(a[3]==600023 && a[4]==304273 && a[6]==442119);
    entry.resize(a[4]+1);
    L next=512,work=0,leaves=0,matching=0,summary[5]={},height=0;
    Path p;
    puts("min\tmax\tverdict\tcompleted\tgrant\texpected\tcomputed\trequests\tvictims\tread\twritten");
    for(;;){
        Verdict kind=walk(p,work);
        ++summary[kind];
        assert(p.low==next && p.high>=p.low);
        if(kind==OK){
            assert(p.high!=INF);
            matching+=p.high-p.low+1;
            fprintf(stderr,"identical %llu..%llu bytes  %u evictions  %u written\n",
                (unsigned long long)p.low,(unsigned long long)p.high,p.evicted,p.write);
        }
        next=p.high+1;
        printf("%llu\t%llu\t%d\t%u\t%u\t%u\t%u\t%u\t%u\t%u\t%u\n",
             (unsigned long long)p.low,(unsigned long long)(p.high==INF?0:p.high),int(kind),
             p.group,p.event,p.due,p.end,p.n,p.evicted,p.load,p.write);
        ++leaves;height=max<L>(height,todo.size());
        if(todo.empty())break;
        auto state=todo.back();todo.pop_back();
        while(undo.size()>state.undo){
            auto [k,v]=undo.back();undo.pop_back();entry[k]=v;
        }
        p=state.path;
    }
    assert(next==0 && undo.empty());
    fprintf(stderr,"%llu leaves  %llu packets evaluated  peak depth %llu  %llu matching capacities\n",
        (unsigned long long)leaves,(unsigned long long)work,(unsigned long long)height,(unsigned long long)matching);
    for(int j=0;j<5;j++)fprintf(stderr,"kind %d  %llu\n",j,(unsigned long long)summary[j]);
}
