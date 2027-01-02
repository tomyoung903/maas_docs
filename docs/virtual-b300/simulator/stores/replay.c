/* Portable event simulation, without libc or any host call.
 * Time is counted in whole cycles. Credits are in 1/14985 cycles.
 * Input is a decoded warp stream. No timing or operator field is read.
 */
typedef unsigned int U;
typedef unsigned long long Q;
typedef unsigned char B;
#define NEVER 0xffffffffu
#define FRESH 0xfffffffeu
#define BIT(x) (1ull<<(x))
#define CHECK(e) do { if(!(e)) { failure=__LINE__;__builtin_trap(); } } while(0)
#define SM 148
#define N 64
#define WHEEL 512
#define SLOTS 37
#define FULL 1036288
#define MIB (1024u*1024u)
enum {ALU=0,LOAD,STORE,COPY,SHARED,EXIT,DRAIN,BARRIER};
enum {TICKS,NS,ISSUES,BARRIERS,BYTES,TAIL,CALLS,MISS,READY,PENDING,WRITES,EVICT,INVALIDATE,
      ENTRY,REMAIN,SECTORS,LANES,FLOORS,PEAK,USED,SERVICE,HITF,MISSF,EXTRA,CAP,SPAN,MERGED,CROSS,LATE,EQUAL,WRONG,NUM};
typedef struct {B slot,kind,count,lag,wr,rd,gap,wait;} Op;
typedef struct {U ip,end,at,stop;} Spec;
typedef struct {Spec state;U gate[8],age,due;B block,port,key,waiting;} Warp;
typedef struct {U post,waiting;} Block;
typedef struct {
    Warp w[N];Block b[N];
    Q alarm[WHEEL],group[SLOTS],opening[64],ready,banned;
    U available[SLOTS],t,active,parked,sm,kind,id;
} Core;
typedef struct {U prev,next;} Tag;
typedef struct {
    U per,blocks,words,extent,nwarp,nwaves,nops,desc,allSpan,readSpan;
} Header;
typedef struct {Q end;U warp,epoch;} Slot;
static Slot *pending;
static U failure,epoch,policy;
static Core core[SM];
static Q out[NUM],credits[240],volume[240];
static U *raw,*arrivals,*stamp;
static Header *input;
static Spec *spec;
static Op *program;
static Tag *tag;
static U cap,allocates,lanes,latency,head,tail,present,origin,tags,readyUntil,diag;
static inline U max(U x,U y){return x>y?x:y;}
static inline U ceiling(Q x){return (U)((x+14984)/14985);}
static inline U low(Q x){return (U)__builtin_ctzll(x);}
static inline Q mask(U p){return 0x1111111111111111ull<<p;}
static inline U resource(U s,U p){return s==7?32:s==8?33+p:8*p+s;}
static inline void fill(U *addr,U count,U value){
    for(U i=0;i<count;i++)addr[i]=value;
}
static inline void clearWide(Q *addr,U count){
    for(U i=0;i<count;i++)addr[i]=0;
}

#ifndef NATIVE
extern unsigned char __heap_base;
U begin(){return (U)&__heap_base;}
U status(){return failure;}
U result(){return (U)out;}
#endif

static U initialize(U *base,U bytes){
    CHECK(bytes>=sizeof(Header));
    input=(Header*)base;
    CHECK(input->per>=1&&input->per<=32&&input->nwarp==input->per*input->blocks);
    CHECK(input->nwaves>=1&&input->extent<=33554432&&input->extent%4==0);
    CHECK(input->words>=14&&input->nops&&input->nwarp);
    Q length=10ull+2ull*input->nops+4ull*input->nwarp+input->desc+input->words;
    CHECK(length*4==bytes);
    tags=input->extent/4;
    program=(Op*)(base+10);
    spec=(Spec*)(program+input->nops);
    arrivals=(U*)(spec+input->nwarp);
    raw=arrivals+input->desc;
    CHECK(raw[0]==0x31525453&&raw[2]==input->nwarp&&raw[3]==input->per&&raw[4]==input->extent);
    CHECK(raw[13]==input->words-14);
    stamp=raw+input->words;
    tag=(Tag*)(stamp+input->extent);
    U start=(bytes+input->extent*4+8*(tags+FULL)+7)&~7u;
    pending=(Slot*)((B*)base+start);
    return start+sizeof(Slot)*input->extent;
}
#ifndef NATIVE
U init(U bytes){
    U limit=__builtin_wasm_memory_size(0)*65536;
    CHECK(begin()<=limit&&bytes<=limit-begin());
    U need=initialize((U*)begin(),bytes);
    CHECK(need<=limit-begin());return need;
}
#endif

/* Recency uses one node per tag. The stamp array has one entry per
 * sector, so touching one 32-byte sector never installs its neighbors. */
static inline void promote(U k){
    if(k==head)return;
    U older=tag[k].next,newer=tag[k].prev;
    if(newer==FRESH){
        if(present==cap){
            U e=tail;CHECK(e!=NEVER);
            tail=tag[e].prev;
            if(tail!=NEVER)tag[tail].next=NEVER;
            else head=NEVER;
            tag[e].prev=FRESH;
            if(e<tags)fill(stamp+e*4,4,0);
            out[EVICT]++;
        } else present++;
    }else{
        CHECK(newer!=NEVER);
        tag[newer].next=older;
        if(older!=NEVER)tag[older].prev=newer;
        else tail=newer;
    }
    tag[k].prev=NEVER;tag[k].next=head;
    if(head!=NEVER)tag[head].prev=k;
    else tail=k;
    head=k;
}
static inline U hashLane(U a){return lanes==1?0:(a^(a>>8)^(a>>16)^(a>>24))%240;}
static inline U transaction(U sector,U write,U t,U warp){
    CHECK(sector<input->extent);
    if(!write||allocates)promote(sector/4);
    U s=stamp[sector];
    if(write){
        out[WRITES]++;
        if(s){stamp[sector]=0;out[INVALIDATE]++;}
    }else if(s){
        U at=origin+t;
        if(s>at)out[PENDING]++;else out[READY]++;
        U due=t+(s>at?s-at:0);
        if(latency&&due<t+294){out[EXTRA]+=t+294-due;out[HITF]++;due=t+294;}
        return due;
    }else out[MISS]++;
    U lane=hashLane(sector);
    const Q now=(Q)t*14985,cost=127u*lanes;
    Q done=(credits[lane]>now?credits[lane]:now)+cost;
    if(write&&policy){
        Slot *s=&pending[sector];
        if(s->epoch==epoch){
            CHECK(s->end>=cost&&s->end<=credits[lane]);
            Q start=s->end-cost;
            if(now>=start){
                out[LATE]++;
                out[EQUAL]+=now==start;
            }else if(policy==2&&s->warp!=warp)out[WRONG]++;
            else {
                // Reuse completion of the latest unpaid reservation for
                // this sector. The lane's current tail can be much later.
                out[MERGED]++;out[CROSS]+=s->warp!=warp;
                return ceiling(s->end);
            }
        }
        s->end=done;s->warp=warp;s->epoch=epoch;
    }
    volume[lane]++;
    credits[lane]=done;
    U due=ceiling(done);
    CHECK(due<1000000000);
    if(!write){
        if(latency&&due<t+434){out[EXTRA]+=t+434-due;out[MISSF]++;due=t+434;}
        CHECK(origin<NEVER-due);
        stamp[sector]=origin+due;
    }
    return due;
}
static inline U visit(Warp *w,const Op *op,U t,U warp){
    CHECK(w->state.at<w->state.stop);
    U word=raw[w->state.at++],count=((word>>25)&31)+1,a=word&33554431;
    U sparse=(word>>30)&1,write=word>>31;
    CHECK((op->kind==STORE)==write&&op->count==count);
    out[CALLS]++;
    out[BYTES]+=32*count;
    U due=t;
    for(U j=0;j<count;++j){
        U id=a+j;
        if(j&&sparse){CHECK(w->state.at<w->state.stop);id=raw[w->state.at++];}
        due=max(due,transaction(id,write,t,warp));
    }
    readyUntil=max(readyUntil,due);
    return due;
}
static void reset(U width,U floors,U allocate,U capacity){
    CHECK((width==1||width==240)&&floors<=1&&allocate<=1&&capacity&&capacity<=FULL);
    lanes=width;latency=floors;allocates=allocate;cap=capacity;
    readyUntil=origin=present=0;head=tail=NEVER;
    epoch=1;
    if(policy)for(U i=0;i<input->extent;i++)pending[i].epoch=0;
    fill(stamp,input->extent,0);
    fill((U*)tag,2*(tags+cap),FRESH);
    clearWide(credits,240);
}
static void disturbance(U n){
    CHECK(n<=cap);
    U before=present;
    for(U i=0;i<n;++i)promote(tags+i);
    CHECK(present==(before+n<cap?before+n:cap));
}
static void crossed(U cycles){
    Q end=0;
    for(U i=0;i<lanes;i++){
        if(credits[i]>end)end=credits[i];
        credits[i]=0;
    }
    CHECK(ceiling(end)<=cycles&&readyUntil<=cycles&&origin<NEVER-cycles);
    out[SERVICE]+=ceiling(end);
    readyUntil=0;origin+=cycles;
    CHECK(epoch<NEVER);epoch++;
}

/* An independent implementation of the same least-time, then least-age
 * scheduler. A warp is either asleep, waiting at a barrier, retired, or in
 * the set of dependency-ready warps for its next issue pipe. */
static inline void admit(Core *c,U id){
    Warp *w=&c->w[id];
    U key=resource(program[w->state.ip].slot,w->port);
    CHECK(key<SLOTS);
    w->key=(B)key;
    c->group[key]|=BIT(id);
    if(c->available[key]<=c->t)c->ready|=BIT(id);
}
static inline void later(Core *c,U id){
    U d=c->w[id].due;CHECK(d>c->t);
    c->alarm[d&(WHEEL-1)]|=BIT(id);
}
static inline void stepTime(Core *c){
    U tick=++c->t;CHECK(tick<1000000000);
    c->banned=0;
    Q *r=&c->opening[tick&63],released=*r;*r=0;
    while(released){
        U a=low(released);
        CHECK(c->available[a]==tick);c->ready|=c->group[a];
        released&=released-1;
    }
    Q *alarm=&c->alarm[tick&(WHEEL-1)],due=*alarm;
    while(due){
        U id=low(due);
        Warp *w=&c->w[id];
        CHECK(w->due>=tick);
        if(w->due==tick){
            *alarm&=~BIT(id);
            admit(c,id);
        }
        due&=due-1;
    }
}
/* Select without touching the queues. All time and age ties end at
 * increasing warp number. DRAIN has a second dynamic block predicate. */
static inline int selectOp(Core *c){
    while(c->active){
        CHECK(c->active>c->parked);
        while(!(c->ready&~c->banned))stepTime(c);
        Q set=c->ready&~c->banned;
        U id=low(set),age=c->w[id].age;
        while((set&=set-1)){
            U i=low(set),a=c->w[i].age;
            if(a<age){age=a;id=i;}
        }
        Warp *w=&c->w[id];
        const Op *op=&program[w->state.ip];
        CHECK(!w->waiting&&w->due<=c->t&&c->available[w->key]<=c->t);
        if(op->kind==DRAIN&&c->b[w->block].post>c->t){
            w->due=c->b[w->block].post;
            c->ready&=~BIT(id);c->group[w->key]&=~BIT(id);later(c,id);
            continue;
        }
        c->id=id;
        return 1;
    }
    return 0;
}
static U lastGrant,finish;
static inline void grant(Core *c){
    U id=c->id,t=c->t;
    Warp *w=&c->w[id];Block *b=&c->b[w->block];
    const Op *a=&program[w->state.ip++];
    U local=t+a->lag,k=w->key;
    CHECK(a->lag>=1&&a->lag<=32&&a->gap);
    c->banned|=mask(w->port);
    c->ready&=~c->group[k];
    c->group[k]&=~BIT(id);
    c->available[k]=local;c->opening[local&63]|=BIT(k);
    U done=local;
    if(a->count)done=max(local,visit(w,a,t,c->sm*N+id));
    finish=max(finish,done);
    lastGrant=max(lastGrant,t);
    out[ISSUES]++;
    if(a->kind==COPY)b->post=max(b->post,done);
    w->gate[a->wr]=max(w->gate[a->wr],done);
    w->gate[a->rd]=max(w->gate[a->rd],local);
    w->age=t+1;w->due=t+a->gap;
    if(w->state.ip==w->state.end){
        CHECK(a->kind==EXIT&&w->state.at==w->state.stop);
        c->active--;return;
    }
    U wait=program[w->state.ip].wait;
    while(wait){
        U idx=(U)__builtin_ctz(wait);wait&=wait-1;
        w->due=max(w->due,w->gate[idx]);
    }
    if(a->kind==BARRIER){
        w->waiting=1;c->parked++;out[BARRIERS]++;
        if(++b->waiting==input->per){
            b->waiting=0;
            U start=id-id%input->per;
            for(U j=start;j<start+input->per;++j){
                Warp *u=&c->w[j];
                CHECK(u->waiting);u->waiting=0;
                u->due=max(u->due,t+1);
                later(c,j);
            }
            c->parked-=input->per;
        }
    }else later(c,id);
}
static U *setup(U sm,U *v,U *end){
    Core *c=&core[sm];
    CHECK(v<end);
    U m=*v++;
    CHECK(m>0&&m<=N&&m%input->per==0&&v+m<=end);
    c->sm=sm;c->active=m;c->t=c->parked=0;c->ready=c->banned=0;
    clearWide(c->alarm,WHEEL);clearWide(c->opening,64);clearWide(c->group,SLOTS);
    fill(c->available,SLOTS,0);
    fill((U*)c->b,2*(m/input->per),0);
    for(U j=0;j<m;j++){
        Warp *w=&c->w[j];
        U which=*v++;
        CHECK(which<input->nwarp);
        w->state=spec[which];fill(w->gate,8,0);
        CHECK(w->state.ip<w->state.end&&w->state.end<=input->nops&&w->state.at>=14&&w->state.at<=w->state.stop&&w->state.stop<=input->words);
        w->age=w->waiting=w->due=0;
        w->block=(B)(j/input->per);w->port=(B)(j&3);
        admit(c,j);
    }
    return v;
}

/* Every SM runs to its next external request. Local grants cannot
 * change another SM. For the audit, the ordered path merges every grant. */
static Core *heap[SM];
static inline int earlier(Core *x,Core *y){
    if(x->t!=y->t)return x->t<y->t;
    U a=x->w[x->id].age,b=y->w[y->id].age;
    if(a!=b)return a<b;
    return x->sm<y->sm;
}
static void order(U i,U n){
    Core *x=heap[i];
    while(2*i+1<n){
        U j=2*i+1;
        if(j+1<n&&earlier(heap[j+1],heap[j]))j++;
        if(!earlier(heap[j],x))break;
        heap[i]=heap[j];i=j;
    }
    heap[i]=x;
}
static int advance(Core *c){
    while(selectOp(c)){
        if(diag||program[c->w[c->id].state.ip].count)return 1;
        grant(c);
    }
    return 0;
}
static Q history[2];
static void run(){
    clearWide(out,NUM);
    clearWide(volume,lanes);
    out[ENTRY]=present;out[LANES]=lanes;out[FLOORS]=latency;out[CAP]=cap;
    out[SPAN]=allocates?input->allSpan:input->readSpan;
    U *v=arrivals,nwarps=0;
    for(U z=0;z<input->nwaves;++z){
        CHECK(v<raw);
        U sms=*v++,size=0,time=0;
        CHECK(sms&&sms<=SM);
        lastGrant=finish=0;
        for(U i=0;i<sms;i++){
            v=setup(i,v,raw);nwarps+=core[i].active;
            if(advance(&core[i]))heap[size++]=&core[i];
        }
        for(U i=size/2;i>0;i--)order(i-1,size);
        while(size){
            Core *c=heap[0];
            CHECK(time<=c->t);time=c->t;
            grant(c);
            if(!advance(c))heap[0]=heap[--size];
            if(size)order(0,size);
        }
        CHECK(lastGrant<finish&&finish<1000000000);
        out[TAIL]+=finish-lastGrant-1;
        out[TICKS]+=finish;
        crossed(finish);
    }
    CHECK(v==raw&&nwarps==input->nwarp);
    out[REMAIN]=present;
    out[NS]=(out[TICKS]*125+253)/254;
    CHECK(out[MERGED]+out[WRONG]+out[LATE]<=out[WRITES]);
    CHECK(out[CROSS]<=out[MERGED]&&out[EQUAL]<=out[LATE]);
    CHECK((policy==1||!out[CROSS])&&(policy==2||!out[WRONG]));
    out[SECTORS]=out[MISS]+out[WRITES]-out[MERGED];
    Q sum=0;
    for(U j=0;j<lanes;++j){
        U u=(U)volume[j];
        sum+=u;out[USED]+=(u>0);
        if(u>out[PEAK])out[PEAK]=u;
    }
    CHECK(out[CALLS]==raw[5]&&out[READY]+out[PENDING]+out[MISS]==raw[8]&&out[WRITES]==raw[9]);
    CHECK(out[BYTES]==(out[WRITES]+raw[8])*32&&out[SECTORS]==sum);
    CHECK(out[SERVICE]<=out[TICKS]&&out[SERVICE]*14985>=out[PEAK]*127*lanes);
    CHECK(out[ISSUES]<=4*SM*out[TICKS]);
    for(U l=head,i=0;l!=NEVER;l=tag[l].next){
        CHECK(l<tags+cap&&i++<present);
        if(l<tags)for(U j=l*4;j<l*4+4;j++)CHECK(stamp[j]<=origin);
        if(tag[l].next==NEVER)CHECK(l==tail&&i==present);
    }
}
static U phase;
void configure(U rule,U ordered){
    phase=0;diag=ordered;failure=0;
    CHECK(rule<=2&&ordered<=1);
    policy=rule;reset(240,1,1,FULL);
}
static U savedHead,savedTail,savedCount,savedTime;
void prime(){
    CHECK(phase<2);
    run();history[phase++]=out[TICKS];
    if(phase==2){
        savedHead=head;savedTail=tail;savedCount=present;savedTime=origin;
    }
}
void follow(U add){
    CHECK(phase==2);phase=3;
    disturbance(add);run();
    if(add==cap)CHECK(out[TICKS]==history[0]);
}
void rewindState(){
    /* JS restores the stamp and tag arrays from the second prime. */
    CHECK(phase==3);
    head=savedHead;tail=savedTail;present=savedCount;origin=savedTime;phase=2;
}
