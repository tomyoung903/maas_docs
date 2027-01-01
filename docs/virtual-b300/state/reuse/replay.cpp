// Per-SM warp clocks with shared sector validity and a fixed bank of service queues.
// All instruction, address and issue rules are shared across the corpus.
#include <algorithm>
#include <array>
#include <cassert>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <sstream>
#include <queue>
#include <vector>
#include <string>
#include <bit>
#include <tuple>
#include <limits>
#ifdef NDEBUG
#error Integrity checks must stay enabled
#endif
using namespace std;
namespace geo {
using U=uint64_t;
using I=uint32_t;
constexpr I never=numeric_limits<I>::max();
U up(U a,U b){return a/b+(a%b!=0);}
struct Inst {
    I bytes=0;
    unsigned char pipe=0,lat=0,gap=0,wr=7,rd=7,wait=0;
    bool store=false,copy=false,drain=false,bar=false,exitOp=false;
    I key(I port) const {
        if(pipe==7)return 32;
        if(pipe==8)return 33+port;
        return port*8+pipe;
    }
};
struct Block { vector<I> paths; };
struct Cluster { I repeat=0; vector<Block> blocks; };
using Wave=vector<Cluster>;
struct Grid {
    U sms,clock,rate;
    I per,ctas;
    vector<vector<Inst>> programs;
    vector<Wave> waves;
    U wanted=0,transfers=0,syncs=0;
    Grid(istream& f){
        string op;U bus,mem;
        assert((f>>op>>sms>>clock>>bus>>mem)&&op=="B"&&(sms==1||sms==148)&&clock==2032000&&bus==7680&&mem==3996000);
        rate=2*mem*(bus/8);
        I np,nw;
        assert((f>>op>>per>>ctas>>np>>nw)&&op=="K"&&per>=1&&per<=32&&ctas>0&&np>0&&nw>0);
        vector<string> pipes={"fp","sfu","exchange","integer","conversion","uniform","control","memory","tensor"};
        vector<string> kinds={"alu","load","store","copy","shared","exit","drain","barrier"};
        vector<U> bytes,sync;
        for(I i=0;i<np;i++){
            I n;
            assert((f>>op>>n)&&op=="P"&&n>0);
            vector<Inst> program;
            U payload=0,bars=0;
            for(I j=0;j<n;j++){
                string unit,kind;I work,size,field;
                assert(f>>unit>>kind>>work>>size>>field);
                Inst a;
                auto p=find(pipes.begin(),pipes.end(),unit);
                assert(p!=pipes.end()&&find(kinds.begin(),kinds.end(),kind)!=kinds.end());
                a.pipe=p-pipes.begin();
                assert(work>=1&&work<=8&&field<131072&&size<=4096&&size%32==0);
                assert((a.pipe==7)==(kind=="load"||kind=="store"||kind=="copy"||kind=="shared"));
                assert((a.pipe==7)==(size>0||kind=="copy"));
                a.lat=max<U>(work,up(size,128));
                a.gap=max(1u,field&15u);a.wr=(field>>5)&7;a.rd=(field>>8)&7;a.wait=field>>11;
                assert(a.wr!=6&&a.rd!=6);
                if(kind!="shared")a.bytes=size;
                a.store=kind=="store";a.bar=kind=="barrier";a.exitOp=kind=="exit";a.copy=kind=="copy";a.drain=kind=="drain";
                if(a.bar)bars++;
                payload+=a.bytes;
                program.push_back(a);
            }
            assert(program.back().exitOp);
            programs.push_back(move(program));bytes.push_back(payload);sync.push_back(bars);
        }
        U count=0;
        for(I w=0;w<nw;w++){
            I groups;string line;assert((f>>op>>groups)&&op=="W"&&groups>0);
            getline(f,line);
            I num=0;Wave wave;
            for(I j=0;j<groups;j++){
                Cluster x;assert(getline(f,line));istringstream in(line);
                assert((in>>op>>x.repeat)&&op=="G"&&x.repeat>0);
                I id; Block block;num+=x.repeat;
                while(in>>id){
                    assert(id<np);
                    wanted+=programs[id].size()*x.repeat;
                    transfers+=bytes[id]*x.repeat;
                    syncs+=sync[id]*x.repeat;
                    block.paths.push_back(id);
                    if(block.paths.size()==per){
                        for(I v:block.paths)assert(sync[v]==sync[block.paths[0]]);
                        x.blocks.push_back(move(block));
                        block=Block{};count+=x.repeat;
                    }
                }
                assert(in.eof()&&block.paths.empty()&&!x.blocks.empty()&&x.blocks.size()*per<=64);
                wave.push_back(move(x));
            }
            assert(num<=sms);
            waves.push_back(move(wave));
        }
        assert(count==ctas&&!(f>>op));
    }
};
// Canonical (buffer, line, sector) input ordered by warp. The uploaded
// compact stream encodes every live external access, including partial writes.
struct Access {
    I word;
    bool store()const{return bool(word>>31);}
    bool sparse()const{return (word>>30)&1u;}
    I count()const{return ((word>>25)&31u)+1;}
    I base()const{return word&((1u<<25)-1);}
};
struct Trace {
    vector<I> data,offset,route;
    // wave -> SM in cohort order -> logical block at slot 0.
    vector<vector<I>> first;
    I extent,warps,reads,writes,uniqueReads,uniqueWrites,all,callCount;
    Trace(const Grid& g,istream& f,istream& p){
        I a[14];
        static_assert(endian::native==endian::little&&sizeof(I)==4);
        assert(f.read((char*)a,sizeof(a))&&a[0]==0x31525453u);
        warps=a[2];extent=a[4];callCount=a[5];
        assert(warps==g.ctas*g.per&&a[3]==g.per&&extent>0&&extent%4==0&&extent<=1u<<25);
        reads=a[8];writes=a[9];uniqueReads=a[10];uniqueWrites=a[11];all=a[12];
        assert(a[13]<=warps+reads+writes && a[13]>=warps+callCount);
        data.resize(a[13]);
        assert(f.read((char*)data.data(),a[13]*4ULL)&&f.peek()==EOF);
        assert(g.transfers==32ULL*(reads+writes));
        // Restore the original per-warp path identifiers. Only the IDs are
        // used. The packet header and the repeated paths are checked as well.
        string text,token;
        I which,total,total2,count;
        assert((p>>token>>which>>total>>total2>>count)&&token=="M"&&which==a[1]);
        assert(total==warps&&total==total2&&count==g.programs.size());
        getline(p,text);
        for(I j=0;j<count;j++)assert(getline(p,text)&&text.starts_with("T "));
        route.resize(warps);
        if(count>1){
            assert((p>>token)&&token=="O");
            for(auto& id:route)assert((p>>id)&&id<count);
        }
        assert(!(p>>token));
        vector<unsigned char> touched(extent,0);
        I pc=0,lo=0,st=0,calls=0,raw=0,widest=0;
        for(I w=0;w<warps;w++){
            I left=data.at(pc++);offset.push_back(pc);
            for(const auto& ins:g.programs.at(route[w]))if(ins.bytes){
                assert(left>0);--left;
                Access req{data.at(pc++)};
                I n=req.count();
                assert(ins.store==req.store()&&ins.bytes==32*n);calls++;
                if(ins.store)st+=n;else lo+=n;
                widest=max(widest,n);
                I codes[32];
                for(I j=0;j<n;j++){
                    I x=(req.sparse()&&j)?data.at(pc++):req.base()+j;
                    assert(x<extent&&find(codes,codes+j,x)==codes+j);
                    touched[x]|=ins.store?2:1;codes[j]=x;
                }
                if(req.sparse())raw++;
            }
            assert(!left);
        }
        offset.push_back(pc+1);
        assert(pc==data.size()&&lo==reads&&st==writes&&calls==a[5]&&raw==a[6]&&widest==a[7]);
        I ur=0,uw=0,ua=0;
        for(auto v:touched){ur+=v&1;uw+=v>>1;ua+=!!v;}
        assert(ur==uniqueReads&&uw==uniqueWrites&&ua==all);
        I origin=0;
        for(const auto& wave:g.waves){
            I blocks=0;vector<I> columns;
            for(const auto& cl:wave)blocks+=cl.repeat*I(cl.blocks.size());
            I sm=I(min<U>(g.sms,blocks));
            vector<bool> assigned(sm);
            for(const auto& cl:wave){
                I used=0;
                for(I x=0;x<sm;x++){
                    if(assigned[x])continue;
                    if(1+(blocks-1-x)/sm!=cl.blocks.size())continue;
                    bool same=true;
                    for(I j=0;j<cl.blocks.size();j++){
                        const auto& ids=cl.blocks[j].paths;
                        if(!equal(ids.begin(),ids.end(),route.begin()+(origin+x+sm*j)*g.per)){
                            same=false;break;
                        }
                    }
                    if(same){
                        assigned[x]=true;
                        columns.push_back(origin+x);
                        used++;
                    }
                }
                assert(used==cl.repeat);
            }
            assert(columns.size()==sm);
            first.push_back(move(columns));origin+=blocks;
        }
        assert(origin==g.ctas);
    }
};
struct Tag {
    I prev=never,next=never;
    I ready[4]{}; // 0 absent, otherwise absolute response tick + 1
    bool active=false;
};
struct History {
    U hit=0,pending=0,miss=0,writes=0,kick=0,invalidate=0,requests=0,entry=0;
};
struct Buffer {
    static constexpr I cardLines=132644864u/128;
    I cap,front=never,back=never,present=0;
    History stats;
    vector<Tag> tags;
    I lanes=1;
    bool floors=false,allocate=false;
    I footprint=0;
    void intervene(I d){
        assert(d<=cap&&tags.size()==trace.extent/4);
        I n=present;
        tags.resize(trace.extent/4+d);
        for(I j=0;j<d;j++)moveUp(trace.extent/4+j);
        assert(present==min(cap,n+d));
        I target=0,scratch=0;
        for(I j=front;j!=never;j=tags.at(j).next){
            if(j>=trace.extent/4){
                assert(target==0 && j==trace.extent/4+d-1-scratch);
                scratch++;
            }else target++;
        }
        assert(scratch==d && target==min(n,cap-d));
    }
    array<U,240> credit{},counts{};
    U serviceFloor=0,hitFloor=0,missFloor=0,extra=0;
    I lastDue=0;
    I lane(U id)const{
        if(lanes==1)return 0;
        return I((id^(id>>8)^(id>>16)^(id>>24)^(id>>32))%lanes);
    }
    I origin=0;
    const Trace& trace;
    explicit Buffer(const Trace& r,I size,I width,bool lag):
      cap(size),tags(cap?r.extent/4:0),lanes(width),floors(lag),trace(r){assert(width==1||width==240);}
    I measure(bool stores)const{
        vector<unsigned char> mark(trace.extent/4);
        I n=0;
        for(I w=0;w<trace.warps;w++){
            I pos=trace.offset.at(w),end=trace.offset.at(w+1)-1;
            while(pos<end){
                Access r{trace.data.at(pos++)};
                for(I j=0;j<r.count();j++){
                    I id=(r.sparse()&&j)?trace.data.at(pos++):r.base()+j;
                    if(stores||!r.store()){
                        auto& m=mark.at(id/4);
                        if(!m){m=1;n++;}
                    }
                }
            }
            assert(pos==end);
        }
        return n;
    }
    void moveUp(I ix){
        assert(ix<tags.size()&&cap>0);
        auto& e=tags[ix];
        if(e.active){
            if(ix==front)return;
            assert(e.prev!=never);
            tags[e.prev].next=e.next;
            if(e.next!=never)tags[e.next].prev=e.prev;
            else {assert(ix==back);back=e.prev;}
        }else{
            if(present==cap){
                assert(back!=never&&front!=never);
                auto& v=tags[back];assert(v.active&&v.next==never);
                if(v.prev!=never)tags[v.prev].next=never;
                else {assert(present==1);front=never;}
                back=v.prev;v=Tag{};--present;++stats.kick;
            }
            present++;
        }
        e.active=true;e.prev=never;e.next=front;
        if(front!=never)tags[front].prev=ix;
        else {assert(back==never);back=ix;}
        front=ix;
    }
    I issue(I& pos,const Inst& a,I tick,const Grid& g){
        Access req{trace.data.at(pos++)};
        assert(a.bytes==32*req.count()&&a.store==req.store());
        I done=tick;
        ++stats.requests;
        for(I j=0;j<req.count();j++){
            const I id=(req.sparse()&&j)?trace.data.at(pos++):req.base()+j;
            const I line=id/4,k=id%4;
            if(a.store){
                stats.writes++;
                // Partial stores cannot install a known complete sector.
                // Allocation secures a tag, not the unknown bytes of a partial store.
                if(allocate&&cap)moveUp(line);
                if(cap&&tags[line].ready[k]){
                    tags[line].ready[k]=0;
                    stats.invalidate++;
                }
            }else if(cap){
                moveUp(line);
                I at=tags[line].ready[k];
                if(at){
                    I stamp=at-1;
                    if(stamp>origin+tick){
                        ++stats.pending;
                        done=max(done,stamp-origin);
                    }else ++stats.hit;
                    if(floors){
                        const I due=stamp>origin+tick?stamp-origin:tick;
                        if(due<tick+294){++hitFloor;extra+=tick+294-due;}
                        done=max(done,tick+294);
                    }
                    continue;
                }
                stats.miss++;
            }else stats.miss++;
            const I path=lane(id);
            ++counts[path];
            U& next=credit[path];
            next=max(next,U(tick)*g.rate)+32*g.clock*lanes;
            assert(up(next,g.rate)<1000000000);
            I end=I(up(next,g.rate));
            if(floors&&!a.store&&end<tick+434){
                ++missFloor;extra+=tick+434-end;
                end=tick+434;
            }
            if(cap&&!a.store){
                assert(origin<never-end-1);
                tags[line].ready[k]=origin+end+1;
            }
            done=max(done,end);
        }
        lastDue=max(lastDue,done);
        return done;
    }
    void cross(I ticks,const Grid& g){
        U peak=*max_element(credit.begin(),credit.end());
        assert(peak<=ticks*g.rate&&origin<never-ticks-1&&lastDue<=ticks);
        serviceFloor+=up(peak,g.rate);
        credit.fill(0);lastDue=0;origin+=ticks;
    }
    void begin(){
        assert(!lastDue&&*max_element(credit.begin(),credit.end())==0);
        stats=History{};stats.entry=present;counts.fill(0);
        serviceFloor=0;hitFloor=0;missFloor=0;extra=0;
    }
    void end()const{
        assert(stats.miss+stats.pending+stats.hit==trace.reads&&stats.writes==trace.writes);
        assert(stats.requests==trace.callCount&&present<=cap&&*max_element(credit.begin(),credit.end())==0);
        I count=0,prev=never;
        for(I j=front;j!=never;j=tags[j].next){
            auto& a=tags.at(j);
            assert(a.active&&a.prev==prev&&count<cap);
            for(auto v:a.ready)assert(!v||v<=origin+1);
            prev=j;count++;
        }
        assert(count==present&&prev==back);
    }
};

struct State {
    I addr=0,stop=0;
    const Inst* ip=nullptr;
    const Inst* end=nullptr;
    I age=0,eligible=0;
    I gate[8]{};
    bool wait=false;
};
struct Slot {
    I left=0,final=0,count=0,post=0;
    bool fresh=false;
};
struct Event {
    I at=never,rank=never;
    I unit=never,who=never;
    bool operator>(const Event& e) const {
        return tie(at,rank,unit,who)>tie(e.at,e.rank,e.unit,e.who);
    }
};
struct Core {
    I rep=1,started=0;
    vector<State> warp;
    vector<Slot> blocks;
    I ports[4]{},resource[37]{};
    void assign(const Grid& g,I ix,const Block& b,I t){
        blocks[ix]={g.per,0,0,0,t!=0};started++;
        assert(b.paths.size()==g.per);
        for(I i=0;i<g.per;i++){
            auto& x=warp[ix*g.per+i];auto& a=g.programs[b.paths[i]];
            x=State{};x.ip=a.data();x.end=x.ip+a.size();x.age=x.eligible=t;
        }
    }
    Core(const Grid& g,const Cluster& m,I copies):rep(copies),
        warp(m.blocks.size()*g.per),blocks(m.blocks.size()){
        for(I i=0;i<blocks.size();i++)assign(g,i,m.blocks[i],0);
    }
    Event choose(I id,I per,I floor) const{
        Event r;r.unit=id;
        for(I i=0;i<blocks.size();i++){
            auto& b=blocks[i];
            if(!b.left&&b.final&&b.final<r.at)r={b.final,0,id,i};
        }
        for(I j=0;j<warp.size();j++){
            const auto& w=warp[j];
            if(w.ip==w.end||w.wait||w.eligible>r.at)continue;
            I p=j&3;
            auto& a=*w.ip;
            I x=max(max(floor,w.eligible),max(ports[p],resource[a.key(p)]));
            if(a.drain)x=max(x,blocks[j/per].post);
            if(x<r.at||(x==r.at&&w.age+1<r.rank))r={x,w.age+1,id,j};
        }
        return r;
    }
};
struct Result {
    U ticks=0,instr=0,bytes=0,bars=0,events=0,tail=0,exits=0,reuse=0,first=0,closed=0,next=0,last=0;
    vector<I> loads;
    void append(const Result& d){
        ticks+=d.ticks;instr+=d.instr;bytes+=d.bytes;bars+=d.bars;events+=d.events;tail+=d.tail;
    }
    void audit(const Grid& g,bool stream) const{
        assert(instr==g.wanted&&bytes==g.transfers&&bars==g.syncs&&instr<=4*g.sms*ticks);
        assert(!stream||ticks>=up(bytes*g.clock,g.rate));
    }
};
Result segment(const Grid& g,I begin,Buffer& memory){
    vector<Core> cores;
    for(const auto& c:g.waves.at(begin)){
        for(I i=0;i<c.repeat;i++)cores.emplace_back(g,c,1);
    }
    const auto& trace=memory.trace;
    auto& first=trace.first.at(begin);
    assert(first.size()==cores.size());
    for(I i=0;i<cores.size();i++){
        auto& c=cores[i];
        for(I j=0;j<c.warp.size();j++){
            I w=(first[i]+I(first.size())*(j/g.per))*g.per+j%g.per;
            c.warp[j].addr=trace.offset.at(w);
            c.warp[j].stop=trace.offset.at(w+1)-1;
        }
    }
    priority_queue<Event,vector<Event>,greater<Event>> q;
    for(I i=0;i<cores.size();i++){
        auto e=cores[i].choose(i,g.per,0);assert(e.at!=never);q.push(e);
    }
    Result r;

    I last=0,tick=0;
    while(!q.empty()){
        auto e=q.top();q.pop();
        I t=e.at;assert(t>=tick&&t<1000000000&&e.rank<=t+1);tick=t;
        auto& c=cores[e.unit];
        if(!e.rank){
            auto& s=c.blocks[e.who];
            assert(s.left==0&&s.final==t&&!s.count&&s.post<=t);
            s.final=0;
            if(!r.exits)r.first=t;
            r.exits+=c.rep;
            if(!s.fresh)r.closed=t;

        }else{
            I j=e.who,slot=j/g.per,port=j&3;
            auto& s=c.blocks[slot];auto& w=c.warp[j];
            assert(s.left>0&&t>=w.eligible&&!w.wait&&w.ip!=w.end);
            if(!r.next&&s.fresh)r.next=t;
            const Inst& a=*w.ip++;
            I local=t+a.lat,done=local;
            c.ports[port]=t+1;
            c.resource[a.key(port)]=local;
            if(a.bytes){
                U demand=U(a.bytes)*c.rep;
                r.bytes+=demand;
                done=max(done,memory.issue(w.addr,a,t,g));
            }
            if(a.copy)s.post=max(s.post,done);
            w.gate[a.wr]=max(w.gate[a.wr],done);
            w.gate[a.rd]=max(w.gate[a.rd],local);
            w.age=t+1;w.eligible=t+a.gap;
            if(w.ip==w.end){assert(a.exitOp);s.left--;}
            else{
                for(I z=w.ip->wait;z;z&=z-1)w.eligible=max(w.eligible,w.gate[countr_zero(z)]);
            }
            s.final=max(s.final,done);
            if(a.bar){
                r.bars+=c.rep;w.wait=true;
                if(++s.count==g.per){
                    for(I k=0;k<g.per;k++){
                        auto& u=c.warp[slot*g.per+k];
                        assert(u.wait);u.wait=false;u.eligible=max(t+1,u.eligible);
                    }
                    s.count=0;
                }
            }
            r.events++;r.instr+=c.rep;last=t+1;
        }
        auto next=c.choose(e.unit,g.per,t);
        if(next.at!=never)q.push(next);
    }
    assert(tick>=last);
    r.ticks=tick;r.tail=tick-last;
    for(auto& c:cores){
        r.loads.push_back(c.started);
        for(auto& s:c.blocks)assert(!s.count&&!s.final&&!s.left&&s.post<=tick);
        for(auto& w:c.warp)assert(w.ip==w.end&&!w.wait&&w.addr==w.stop);
    }
    return r;
}
U replay(const Grid& g,Buffer& memory,const string& policy){
    memory.begin();
    Result r;
    for(I i=0;i<g.waves.size();i++){
        auto v=segment(g,i,memory);
        r.append(v);r.exits+=v.exits;
        memory.cross(I(v.ticks),g);
    }
    assert(r.exits==g.ctas);r.audit(g,false);
    memory.end();
    const auto& h=memory.stats;
    assert(r.ticks>=up(32*(h.miss+h.writes)*g.clock,g.rate));
    U total=0,peak=0,used=0;
    for(auto n:memory.counts){
        peak=max(peak,n);
        total+=n;
        used+=(n>0);
    }
    assert(total==h.miss+h.writes&&peak*memory.lanes>=total);
    assert(r.ticks>=memory.serviceFloor&&memory.serviceFloor>=up(peak*32*memory.lanes*g.clock,g.rate));
    assert(memory.hitFloor<=h.hit+h.pending && memory.missFloor<=h.miss);
    cout<<policy<<' '<<r.ticks<<' '<<up(r.ticks*1000000,g.clock)<<' '<<r.instr<<' '<<r.bars<<' '<<r.bytes
        <<' '<<r.tail<<' '<<h.requests<<' '<<h.miss<<' '<<h.hit<<' '<<h.pending<<' '<<h.writes<<' '<<h.kick
        <<' '<<h.invalidate<<' '<<h.entry<<' '<<memory.present<<' '<<h.miss+h.writes
        <<' '<<memory.lanes<<' '<<memory.floors<<' '<<peak<<' '<<used<<' '<<memory.serviceFloor
        <<' '<<memory.hitFloor<<' '<<memory.missFloor<<' '<<memory.extra<<' '<<memory.cap<<' '<<memory.footprint<<'\n';
    return r.ticks;
}
}
int main(int argc,char** argv){
    using namespace geo;
    assert(argc>=6);
    ifstream f(argv[1]),q(argv[2],ios::binary),p(argv[3]);
    assert(f&&q&&p);
    Grid g(f);Trace trace(g,q,p);
    const string code=argv[4];
    assert(code.size()==3&&(code[0]=='C'||code[0]=='R')&&(code[1]=='1'||code[1]=='0'));
    assert(string("ANDM").find(code[2])!=string::npos);
    bool dup=(code[2]=='D'||code[2]=='M'),alloc=(code[2]=='A'||code[2]=='D');
    I cap=dup?Buffer::cardLines*2/3:Buffer::cardLines;
    Buffer model(trace,cap,code[0]=='R'?240:1,code[1]=='1');
    model.allocate=alloc;
    I span=model.footprint=model.measure(alloc);
    bool disjoint=trace.uniqueReads+trace.uniqueWrites==trace.all;
    auto first=replay(g,model,code+"_p");
    assert(model.stats.miss>=trace.uniqueReads&&model.stats.entry==0);
    assert(model.present==min(span,cap));
    if(span<=cap&&disjoint)assert(model.stats.miss==trace.uniqueReads);
    auto second=replay(g,model,code+"_q");
    if(span<=cap&&disjoint)assert(model.stats.miss==0);
    cout.flush();
    vector<I> seen;
    for(int i=5;i<argc;i++){
        I d=unsigned(stoul(argv[i]));
        bool full=string(argv[i]).starts_with("+");
        d=min(cap,d*(alloc?2u:1u));
        if(!full&&d+span<=cap)d=0;
        if(find(seen.begin(),seen.end(),d)!=seen.end())continue;
        seen.push_back(d);
        Buffer pass(model);
        pass.intervene(d);
        auto n=replay(g,pass,code+"_"+to_string(d));
        assert(pass.stats.entry==min(span+d,cap));
        assert(pass.present==min(span+d,cap));
        if(d==cap){
           assert(n==first);
           assert(pass.stats.miss>=trace.uniqueReads);
        }
        if(d+span<=cap&&disjoint)assert(n==second&&pass.stats.miss==0);
        cout.flush();
    }
}
