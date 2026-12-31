// CTA admission fronts, exact rational queues and independent SM issue for vector kernels.
// No kernel identifiers, time observations or clock fitting.
// Predecoded instructions keep result delay and service occupancy separate.
// In ordered mode an explicit RAW check runs at every program point.
#include <algorithm>
#include <array>
#include <cassert>
#include <bit>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;
using u32 = uint32_t;
using u64 = uint64_t;
constexpr u32 sms=148, ports=4;
constexpr u64 den=1077046875, hbm=146050000, l2=48719232;
static_assert(den*16*2032==hbm*239760 && den*512*2032==l2*23000000);
constexpr u32 ceil_t(u64 a) { return (a+den-1)/den; }
constexpr u32 INF=0x7fffffff;
struct Rule {
    u32 links, hit, latency, limit;
    bool operator==(const Rule&)const=default;
};
struct I { u32 unit, kind, work, gap, wr, rd, waits, result; vector<u32> sources; };
struct Warp { u32 pc, ready, age, gate[6]; };
struct Block { u32 stop, left, ordinal; };
struct Event {
    u32 tick, order, sm, index;
    auto operator<=>(const Event&)const=default;
};
struct Policy { u32 region,front,period,warp; }; // 0 global, 1 alternating, 2 consecutive
struct Admission {
    u32 count[2]{}, available[2]{}, nextLocal[sms]{};
    u32 firstLast=0,firstRefill=INF,latest=0;
    u64 forced=0,delayed=0,waiting=0,blocked=0,signature=11;
    Policy policy;
    explicit Admission(Policy p):policy(p){}
    u32 open(u32 sm,u32 t,u32 ordinal,bool first){
        const auto [map,front,period,warp]=policy;
        const u32 d=(map==0?0:map==1?sm%2:sm/(sms/2));
        u32 at;
        if(first){
            at=front?count[d]/front:0;
            ++count[d];
            firstLast=max(at,firstLast);
        }else{
            at=max(available[d],t);
            firstRefill=min(firstRefill,at);
            ++forced;
        }
        assert(at>=t);
        if(!first)assert(available[d]<=at);
        available[d]=at+period;
        delayed+=at>t;waiting+=at-t;
        const u32 start=max(at,nextLocal[sm]);
        blocked+=start-at;
        nextLocal[sm]=start+4*warp;
        latest=max(latest,start+3*warp);
        signature=signature*1000033+(sm+1)*1000000033ULL+ordinal*100003ULL+at*1009ULL+start;
        return start;
    }
    void print()const{
        cout<<' '<<count[0]<<' '<<count[1]<<' '<<firstLast<<' '<<(forced?firstRefill:0)
        <<' '<<latest<<' '<<forced<<' '<<delayed<<' '<<waiting<<' '<<blocked<<' '<<signature;
    }
};
struct Device {
    Warp warp[64]{};
    Block block[16]{};
    u32 port[4]{}, fabric[65]{}, now=0,n=0;
    u32 most=0;
    priority_queue<u32,vector<u32>,greater<>> releases;
    // Per-SM diagnostic only. Overflow is intentional and has no scheduling effect.
    u64 sig=17;
    void note(u32 wi,u32 t,u32 done){
        sig = sig*1000003 + u64(wi+1)*1000000000039ULL + u64(t)*10000019 + done;
    }
    void open(u32 b,u32 t,u32 ord,u32 warpGap){
        assert(b<16 && block[b].left==0);
        block[b]={0,4,ord};
        for(u32 k=b*4;k<b*4+4;k++)warp[k]=Warp{0,t+(k%4)*warpGap,t+(k%4)*warpGap,{}};
        n=max(n,b+1);
    }
    void due(u32 t){
        while(!releases.empty() && releases.top()<=t)releases.pop();
    }
};
struct Report {
    u64 issues=0,read=0,store=0,exits=0,refills=0;
    u32 first=0,finish=0,lastGrant=0,firstRead=0,lastRead=0,peak=0;
    u64 h=0,l=0,signature=0,hold=0,readWait=0;
};
struct Machine {
    Rule law;
    Admission dispatch;
    const vector<I>& code;
    u32 n,cap,arity,launched;
    vector<Device> sm;
    vector<array<u32,512>> results;
    Report z;
    bool ordered;
    priority_queue<Event,vector<Event>,greater<>> jobs;
    Machine(Rule law,const vector<I>& v,u32 n,u32 cap,u32 arity,bool full,Policy p):
        law(law),dispatch(p),code(v),n(n),cap(cap),arity(arity),launched(min(cap*sms,n)),sm(min(n,sms)),results(full?64*min(n,sms):0),ordered(full){
        for(u32 a=0;a<launched;a++) sm[a%sms].open(a/sms,dispatch.open(a%sms,0,a,true),a,p.warp);
    }
    static u32 res(const I& j,u32 wi){return j.unit==8?64:16*(wi%4)+j.unit;}
    Event pick(u32 id){
        auto& x=sm[id];
        x.due(x.now);
        u32 release=0;
        if(law.limit && x.releases.size()==law.limit/16) release=x.releases.top();
        u32 t=INF,o=INF,w=0;
        for(u32 b=0;b<x.n;b++){
            auto& q=x.block[b];
            if(q.left==0){
                if(q.stop && (q.stop<t || (q.stop==t && o)))t=q.stop,o=0,w=b;
                continue;
            }
            for(u32 wi=b*4;wi<b*4+4;wi++){
                const auto& p=x.warp[wi];
                if(p.pc==code.size())continue;
                const I& j=code[p.pc];
                u32 at=max(max(p.ready,x.port[wi%4]),max(x.now,x.fabric[res(j,wi)]));
                if(j.kind==1) at=max(at,release);
                if(at<t || (at==t && p.age+1<o))t=at,o=p.age+1,w=wi;
            }
        }
        return {t,o,id,w};
    }
    void retire(Event e){
        auto& x=sm[e.sm];
        auto& b=x.block[e.index];
        assert(x.now<=e.tick && e.tick==b.stop && !b.left && e.tick);
        x.now=e.tick;
        x.note(64+e.index,e.tick,b.ordinal);
        if(!z.exits)z.first=e.tick;
        z.finish=max(z.finish,e.tick);
        z.exits++;
        b.stop=0;
        if(launched<n){
            const u32 start=dispatch.open(e.sm,e.tick,launched,false);
            x.open(e.index,start,launched++,dispatch.policy.warp);
            z.refills++;
        }
    }
    u32 memory(Device& x,const I& j,u32 t,u32 done){
        bool read=j.kind==1;
        u64 ready=u64(t)*den;
        if(law.links==2) ready=z.l=max(z.l,ready)+l2;
        if(!read||!law.hit)ready=z.h=max(ready,z.h)+hbm;
        const u32 q=ceil_t(ready);
        done=max(done,q);
        if(read){
            if(!z.read)z.firstRead=t;
            z.lastRead=max(z.lastRead,t);
            z.read++;
            if(law.latency)done=max(done,(law.latency==2?q:t)+(law.hit?294:434));
            x.due(t);
            x.releases.push(done);
            x.most=max(x.most,u32(x.releases.size())*16);
            assert(!law.limit||x.most<=law.limit);
            z.hold+=16ULL*(done-t);
            z.readWait+=q-t;
        }else z.store++;
        return done;
    }
    void issue(Event e){
        Device& x=sm[e.sm];
        const u32 t=e.tick,w=e.index,slot=w/4;
        assert(t>=x.now && t<INF && e.order>0);
        auto& p=x.warp[w];
        const I& j=code[p.pc];
        assert(p.ready<=t && x.port[w%4]<=t && x.fabric[res(j,w)]<=t);
        const u32 local=t+j.work;
        u32 done=j.unit==8?memory(x,j,t,local):t+j.result;
        if(ordered){
            auto& r=results[64*e.sm+w];
            for(auto earlier:j.sources){
                assert(earlier<p.pc && r[earlier]>0 && r[earlier]<=t);
            }
            r[p.pc]=done;
        }
        if(j.wr<6)p.gate[j.wr]=max(p.gate[j.wr],done);
        if(j.rd<6)p.gate[j.rd]=max(p.gate[j.rd],local);
        p.pc++;
        p.age=t+1;
        p.ready=t+j.gap;
        x.now=t;
        x.port[w%4]=t+1;
        x.fabric[res(j,w)]=local;
        auto& b=x.block[slot];
        assert(b.left && done>t);
        b.stop=max(b.stop,done);
        if(p.pc<code.size()){
            for(u32 mask=code[p.pc].waits;mask;mask&=mask-1)
                p.ready=max(p.ready,p.gate[countr_zero(mask)]);
            if(ordered){
                auto& r=results[64*e.sm+w];
                for(auto earlier:code[p.pc].sources){
                    assert(r[earlier] && r[earlier]<=p.ready);
                    p.ready=max(p.ready,r[earlier]);
                }
            }
        }else{
            assert(j.kind==3);
            b.left--;
        }
        x.note(w,t,done);
        z.lastGrant=max(t,z.lastGrant);
        z.issues++;
    }
    // Independent local instructions may run until the next global event.
    // With ordered=true the scheduler queues every grant for checking.
    void advance(u32 id){
        for(;;){
            Event e=pick(id);
            if(e.tick==INF)return;
            if(ordered||e.order==0||code[sm[id].warp[e.index].pc].unit==8){
                jobs.push(e);
                return;
            }
            issue(e);
        }
    }
    Report run(){
        for(u32 id=0;id<sm.size();id++) advance(id);
        u32 prev=0;
        while(!jobs.empty()){
            auto e=jobs.top();jobs.pop();
            assert(e.tick>=prev);
            prev=e.tick;
            if(e.order)issue(e);else retire(e);
            advance(e.sm);
        }
        for(auto& x:sm){
            x.due(z.finish);
            assert(x.releases.empty());
            z.signature=z.signature*1000003+x.sig;
            z.peak=max(z.peak,x.most);
        }
        assert(z.exits==n && launched==n && z.issues==4ULL*n*code.size());
        assert(z.read==4ULL*n*arity && z.store==4ULL*n && z.finish>z.lastGrant);
        assert(z.issues<=4ULL*sms*z.finish && z.finish>=ceil_t(max(z.h,z.l)));
        assert(z.h >= hbm*(z.store+(law.hit?0:z.read)));
        assert(z.l >= (law.links==2?l2*(z.store+z.read):0));
        assert(z.hold<=u64(z.finish)*sm.size()*z.peak);
        assert(dispatch.latest<z.finish&&dispatch.forced==z.refills);
        return z;
    }
};
int main(int argc,char** argv){
    ios::sync_with_stdio(false);
    bool full=argc==2&&string(argv[1])=="ordered";
    assert(argc==1||full);
    u32 n,cap,a,len,count;
    while(cin>>n>>cap>>a>>len>>count){
        assert(n && n<=32768 && cap>0 && cap<=16 && len && len<=512 && a && a<=3);
        vector<I> code;
        u32 reads=0,stores=0;
        for(u32 i=0;i<len;i++){
            u32 unit,k,d,c,lat,src;
            cin>>unit>>k>>d>>c>>lat>>src;
            assert(cin && unit<16 && src<=i && 1<=lat && lat<=42 && k<4 && (unit==8)==(k==1||k==2));
            assert((i+1==len)==(k==3) && c<131072 && (c/32%8)!=6 && (c/256%8)!=6);
            assert(d>=1&&d<=16&&(unit!=8||(d==4&&lat==4)));
            code.push_back(I{unit,k,d,max(1u,c%16),c/32%8,c/256%8,c/2048,lat,{}});
            for(u32 a=0;a<src;a++){
                u32 at;cin>>at;assert(cin && at<i);
                code.back().sources.push_back(at);
            }
            reads+=k==1;stores+=k==2;
        }
        assert(reads==a&&stores==1&&count==1);
        for(u32 i=0;i<count;i++){
            Rule r;Policy p;
            cin>>r.links>>r.hit>>r.latency>>r.limit>>p.region>>p.front>>p.period>>p.warp;
            assert(cin&&p.region<=2&&p.front<=8&&p.period<=2&&p.warp<=1);
            assert(cin && (r.links==1||r.links==2) && r.hit<=1 && r.latency<=2 && (!r.limit||r.limit>=16));
            Machine gpu(r,code,n,cap,a,full,p);
            auto s=gpu.run();
            cout<<s.finish<<' '<<s.issues<<' '<<s.read<<' '<<s.store<<' '<<s.exits<<' '<<s.refills<<' '<<s.first<<' '<<s.lastGrant<<' '<<s.firstRead<<' '<<s.lastRead<<' '<<s.peak<<' '<<s.h<<' '<<s.l<<' '<<s.signature<<' '<<s.hold<<' '<<s.readWait;gpu.dispatch.print();cout<<'\n';
        }
    }
    assert(cin.eof());
}
