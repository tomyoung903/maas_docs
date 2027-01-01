// Reproducible CPU implementation of the vector timing model.
// Read sources are produced internally by two persistent LRU stacks.
// All integer ledgers are exact. The two fingerprints wrap modulo 2^64.
typedef unsigned int u32;
typedef unsigned long long u64;
_Static_assert(sizeof(u64)==8 && sizeof(u32)==4,"integer width");
#define EXPORT(name) __attribute__((export_name(name)))
#define REQ(x) do{ if (!(x)) __builtin_trap(); }while(0)
#define INLINE static inline __attribute__((always_inline))
enum { SM=148, MAX=2147483647, CAP=16, CREDITS=21, DEN=1077046875, HB=146050000, L2=48719232 };
#define NONE (~0ull)
INLINE u32 max(u32 a,u32 b){return a>b?a:b;}
INLINE u64 max64(u64 a,u64 b){return a>b?a:b;}
INLINE u64 min64(u64 a,u64 b){return a<b?a:b;}
typedef struct {
    u32 unit,kind,cost,gap,wr,rd,wait,stream,request;
} Op;
// In one column, time, priority and unit for the head of each of 16 slots.
// Empty slots use MAX. The current minimum is reduced in lexicographic order.
typedef u32 V __attribute__((vector_size(16)));
typedef union {u32 lane[16]; V v[4];} Slots;
typedef struct {Slots time,rank,unit;} Choices;
INLINE V fill(u32 a){return (V){a,a,a,a};}
INLINE V vmax(V a,V b){return __builtin_elementwise_max(a,b);}
INLINE V vmin(V a,V b){return __builtin_elementwise_min(a,b);}
INLINE u32 min16(V a,V b,V c,V d){
    return __builtin_reduce_min(vmin(vmin(a,b),vmin(c,d)));
}
typedef struct {
    Choices choices[4];
    u32 index,now,top,size,stage,nRead;
    u32 port[4],pipe[33],due[32],release[64][6];
    u32 pc[64],age[64],ready[64];
    u32 id[CAP],live[CAP],end[CAP];
    u64 winners[4],finish,next,sig;
} Core;
typedef struct {
    u32 n,active,len,arity,mask,ordered,observe,logWarps,warps,streams;
    u32 credit[2],assigned[2],allocated;
    u32 queue[SM],size;
    u64 ticks,issues,reads,stores,exits,refills,first,lastGrant;
    u64 firstRead,lastRead,peak,hbm,l2,signature,hold,readWait,ns;
    u64 left,right,initialEnd,refillStart,staged,replaced,deferred,delay,localDelay,launchSig;
    u64 even,lower,loads[4][5];
} State;
static u32 words[512][4], trace[512][4], packets[4*32768*4][2];
static u32 sent;
static Op code[513];
static Core cores[SM];
static State s;
static u64 output[49];
EXPORT("input") u32 ptrWords(void){return (u32)&words;}
EXPORT("trace") u32 ptrTrace(void){return (u32)&trace;}
EXPORT("packets") u32 ptrPackets(void){return (u32)&packets;}
EXPORT("output") u32 ptrOutput(void){return (u32)&output;}
// LRU tags are pairs of contiguous 128-byte lines. Key zero is the end
// sentinel. Keys 2*t+1 and 2*t+2 have home 0 and 1 respectively.
enum { LIMIT=4*4*32768, MAXK=2*LIMIT };
typedef struct {
    u32 newest,oldest,n;
    u32 next[MAXK+1],prev[MAXK+1];
} List;
static List sets[2];
static u32 ways,layout,splitHB,items;
static u32 mix[8],snapshot[MAXK+1];
static unsigned char masks[LIMIT];
EXPORT("mix") u32 ptrMix(void){return (u32)&mix;}
EXPORT("masks") u32 ptrMasks(void){return (u32)&masks;}
EXPORT("snapshot") u32 ptrSnapshot(void){return (u32)&snapshot;}
EXPORT("begin") void begin(u32 count,u32 c,u32 policy,u32 split){
    REQ(count>0&&count<=LIMIT&&c<=MAXK&&policy<=1&&split<=1);
    items=count;ways=c;layout=policy;splitHB=split;
    for(u32 i=0;i<2;i++){
        List* a=&sets[i];
        a->newest=a->oldest=a->n=0;
        __builtin_memset(a->next,0,(2*count+1)*sizeof(u32));
        __builtin_memset(a->prev,0,(2*count+1)*sizeof(u32));
    }
}
EXPORT("readState") u32 readState(u32 side){
    REQ(side<=1);
    List* a=&sets[side];
    u32 k=a->newest,last=0;
    for(u32 i=0;i<a->n;i++){
        REQ(k&&k<=2*items&&a->prev[k]==last);
        snapshot[i]=k;last=k;k=a->next[k];
    }
    REQ(!k&&last==a->oldest);
    return a->n;
}
// Touch exactly once, return 1 for a miss.
INLINE u32 accessPair(List* a,u32 k){
    if(!ways)return 1;
    if(k==a->newest)return 0;
    const u32 hi=a->prev[k],lo=a->next[k];
    if(hi){
        a->next[hi]=lo;
        if(lo)a->prev[lo]=hi;
        else a->oldest=hi;
    }else if(a->n==ways){
        u32 e=a->oldest;
        a->oldest=a->prev[e];
        if(a->oldest)a->next[a->oldest]=0;
        else a->newest=0;
        a->prev[e]=0;
    }else a->n++;
    if(a->newest)a->prev[a->newest]=k;
    else a->oldest=k;
    a->prev[k]=0;a->next[k]=a->newest;a->newest=k;
    return hi==0;
}
INLINE u32 lookup(Core* x,const Op* op,u32 w){
    u32 read=op->kind==1;
    u32 src=layout?(x->index>=74):(x->index&1);
    u32 b=x->id[w>>s.logWarps],p=(s.warps*b+(w&(s.warps-1)))*s.streams+op->request;
    REQ(p<items&&op->request<s.streams&&(!read||op->stream<s.arity));
    u32 k=2*p+1;
    u32 left=accessPair(&sets[0],k);
    if(read&&src)accessPair(&sets[1],k);
    u32 right=accessPair(&sets[1],k+1);
    if(read&&!src)accessPair(&sets[0],k+1);
    u32 mask=left+2*right;
    if(s.observe)masks[sent]=(unsigned char)mask;
    mix[mask+(!read)*4]++;
    return mask;
}
INLINE void note(Core* x,u32 what,u32 at,u32 end){
    x->sig=x->sig*1000003ull+(what+1)*1000000000039ull+at*10000019ull+end;
}
INLINE void discard(Core* x,u32 t){
    while(x->nRead && x->due[x->top]<=t){x->nRead--;x->top=(x->top+1)&31;}
}
INLINE void admit(Core* x,u32 b,u32 i,u32 first){
    u32 k=x->index,side=k&1,t=x->now;
    u32 start,grant;
    s.even+=!side;s.lower+=k<74;
    if(first){
        grant=s.assigned[side]++/2;
        s.initialEnd=max(s.initialEnd,grant);
    }else{
        grant=max(t,s.credit[side]);
        s.replaced++;
        if(grant<s.refillStart)s.refillStart=grant;
    }
    s.credit[side]=grant+2;
    s.deferred+=grant>t;
    s.delay+=grant-t;
    start=max(grant,x->stage);
    s.localDelay+=start-grant;
    x->stage=start+s.warps;
    s.staged=max(s.staged,start+s.warps-1);
    s.launchSig=s.launchSig*1000033ull+(k+1)*1000000033ull+i*100003ull+grant*1009ull+start;
    REQ(b<CAP && !x->live[b]);
    x->size=max(x->size,b+1);
    x->id[b]=i;x->end[b]=0;x->live[b]=s.warps;
    for(u32 p=0;p<s.warps;p++){
        u32 w=s.warps*b+p;
        x->age[w]=x->ready[w]=start+p;
        x->pc[w]=0;
        __builtin_memset(x->release[w],0,6*sizeof(u32));
    }
}
INLINE u64 key(u32 t,u32 rank){return ((u64)t<<32)|rank;}
INLINE void mark(Core* x,u32 w,u32 gate){
    // A partition slot is a warp index divided by four, even for eight-warp blocks.
    const u32 p=w&3,b=w>>2;
    Choices* a=&x->choices[p];
    if(w>=s.warps*x->size || x->pc[w]==s.len){
        a->time.lane[b]=MAX;
        return;
    }
    const Op* op=&code[x->pc[w]];
    const u32 pipe=op->unit==8?32:p*8+op->unit;
    u32 t=max(x->ready[w],x->pipe[pipe]);
    if(op->kind==1)t=max(t,gate);
    a->time.lane[b]=t;
    a->unit.lane[b]=op->unit;
    a->rank.lane[b]=((x->age[w]+1)<<6)|w;
}
// The other 15 candidates retain all previous waits. The only resources
// that can delay them are the just-used port and that port's local pipe.
INLINE void choosePort(Core* x,u32 p,u32 unit,u32 freeAt){
    Choices* a=&x->choices[p];
    V port=fill(max(x->port[p],x->now)),resource=fill(unit),free=fill(freeAt);
    V t[4];
    #pragma clang loop unroll(full)
    for(u32 i=0;i<4;i++){
        V delay=free & (V)(a->unit.v[i]==resource);
        a->time.v[i]=t[i]=vmax(a->time.v[i],vmax(delay,port));
    }
    u32 at=min16(t[0],t[1],t[2],t[3]);
    V ranks[4],common=fill(at);
    #pragma clang loop unroll(full)
    for(u32 i=0;i<4;i++){
        ranks[i]=a->rank.v[i]|(V)(t[i]!=common);
    }
    u32 rank=min16(ranks[0],ranks[1],ranks[2],ranks[3]);
    x->winners[p]=at==MAX?NONE:key(at,rank);
}
INLINE void chooseAll(Core* x){
    discard(x,x->now);
    u32 gate=x->nRead<CREDITS?0:x->due[x->top];
    for(u32 p=0;p<4;p++){
        for(u32 w=p;w<64;w+=4)mark(x,w,gate);
        choosePort(x,p,0,0);
    }
}
INLINE void nextEvent(Core* x){
    x->next=min64(x->finish,min64(min64(x->winners[0],x->winners[1]),min64(x->winners[2],x->winners[3])));
}
INLINE void retire(Core* x){
    u32 b=(u32)x->next,t=(u32)(x->next>>32);
    REQ(b<CAP && !x->live[b] && x->end[b]==t && t>=x->now);
    x->now=t;note(x,64+b,t,x->id[b]);
    if(!s.exits++)s.first=t;
    s.ticks=max(s.ticks,t);
    x->end[b]=0;
    if(s.allocated<s.n){
        admit(x,b,s.allocated++,0);s.refills++;
        chooseAll(x);
    }
    x->finish=NONE;
    for(u32 i=0;i<x->size;i++){
        if(x->end[i]&&!x->live[i])
            x->finish=min64(x->finish,key(x->end[i],i));
    }
}
INLINE u32 memory(Core* x,const Op* op,u32 at,u32 end,u32 w){
    u32 read=op->kind==1,cold=lookup(x,op,w);
    if(s.observe){
        packets[sent][0]=at;
        packets[sent][1]=(x->id[w>>s.logWarps]<<14)|(op->request<<11)|((w&(s.warps-1))<<8)|x->index;
        sent++;
    }
    u64 f=at*(u64)DEN;
    s.l2=max64(s.l2,f)+L2;f=s.l2;
    if(!read||cold){
        const u32 charge=splitHB&&read&&cold!=3?HB/2:HB;
        s.hbm=max64(s.hbm,f)+charge;f=s.hbm;
    }
    REQ(f+DEN-1<9007199254740992ull);
    u32 ready=(u32)((f+DEN-1)/DEN);
    end=max(end,ready);
    if(!read){s.stores++;return end;}
    if(!s.reads++)s.firstRead=at;
    s.lastRead=at;
    end=max(end,at+(cold?434:294));
    discard(x,at);
    REQ(x->nRead<CREDITS);
    u32 i=x->nRead++,a=x->top;
    while(i && x->due[(a+i-1)&31]>end){
        x->due[(a+i)&31]=x->due[(a+i-1)&31];i--;
    }
    x->due[(a+i)&31]=end;
    u64* u=s.loads[op->stream];
    if(!u[0]++)u[1]=at;
    u[2]=at;u[3]+=ready-at;u[4]+=end-at;
    s.peak=max(s.peak,16*x->nRead);
    s.hold+=16ull*(end-at);s.readWait+=ready-at;
    return end;
}
INLINE void issue(Core* x){
    u32 at=x->next>>32,w=x->next&63,p=w&3,i=x->pc[w],b=w>>s.logWarps;
    const Op* op=&code[i];
    u32 pipe=op->unit==8?32:p*8+op->unit;
    u32 local=at+op->cost;
    u32 end=pipe==32?memory(x,op,at,local,w):local;
    if(!x->index&&!x->id[b]&&!(w&(s.warps-1))){
        trace[i][0]=i;trace[i][1]=at;trace[i][2]=end;trace[i][3]=local;
    }
    u32* gs=x->release[w];
    if(op->wr<6)gs[op->wr]=max(gs[op->wr],end);
    if(op->rd<6)gs[op->rd]=max(gs[op->rd],local);
    REQ(at>=x->now&&at<16777216);
    x->now=at;x->pc[w]=i+1;x->age[w]=at+1;x->port[p]=at+1;x->pipe[pipe]=local;
    x->end[b]=max(x->end[b],end);
    u32 bound=at+op->gap;
    if(i+1<s.len){
        u32 waits=code[i+1].wait;
        while(waits){
            const u32 k=__builtin_ctz(waits);bound=max(bound,gs[k]);waits&=waits-1;
        }
    }else if(!--x->live[b])x->finish=min64(x->finish,key(x->end[b],b));
    x->ready[w]=bound;
    note(x,w,at,end);
    s.lastGrant=max(s.lastGrant,at);s.issues++;
    // Only the issuing partition can change after a private step. Shared
    // memory service and CTA admission refresh all four candidates.
    if(pipe==32)chooseAll(x);
    else{
        discard(x,at);
        mark(x,w,x->nRead<CREDITS?0:x->due[x->top]);
        choosePort(x,p,op->unit,local);
    }
}
// Issue private steps eagerly. Synchronize at memory operations and block exits.
static int advance(Core* x){
    for(;;){
        nextEvent(x);
        if(x->next==NONE)return 0;
        if(s.ordered||(u32)x->next<64||code[x->pc[x->next&63]].unit==8)return 1;
        issue(x);
    }
}
// The local tie-break uses the warp slot, but the global one uses the SM ID.
INLINE u64 priority(u32 sm){
    u64 v=cores[sm].next;
    return ((v&~63ull)<<2)|sm;
}
INLINE void sift(u32 i){
    u32 first=s.queue[i],j;
    u64 key0=priority(first);
    while((j=i+i+1)<s.size){
        if(j+1<s.size&&priority(s.queue[j+1])<priority(s.queue[j]))j++;
        if(priority(s.queue[j])>=key0)break;
        s.queue[i]=s.queue[j];i=j;
    }
    s.queue[i]=first;
}
EXPORT("run") u32 run(u32 n,u32 cap,u32 arity,u32 len,u32 mask,u32 ordered,u32 observe,u32 warps){
    REQ(n>0&&n<=32768&&cap>0&&cap<=16&&arity>=1&&arity<=4&&len>=3&&len<=512&&mask<(1u<<arity));
    REQ((warps==4||warps==8)&&cap*warps<=64);
    u32 loads=0,stores=0;
    for(u32 i=0;i<len;i++){
        u32 u=words[i][0],k=words[i][1],d=words[i][2],ctrl=words[i][3];
        u32 wr=ctrl>>5&7,rd=ctrl>>8&7;
        REQ(u<=8&&k<=3&&d&&d<=8&&ctrl<131072&&wr!=6&&rd!=6);
        REQ((u==8)==(k==1||k==2)&&(i+1==len)==(k==3)&&(u!=8||d==4));
        code[i]=(Op){u,k,d,max(1,ctrl&15),wr,rd,ctrl>>11,loads,loads+stores};
        loads+=k==1;stores+=k==2;
    }
    REQ(loads==arity&&stores>=1&&stores<=2&&items==warps*n*(stores+arity)&&mask==0);
    __builtin_memset(mix,0,sizeof(mix));
    __builtin_memset(&s,0,sizeof(s));sent=0;
    s.warps=warps;s.logWarps=warps==8?3:2;s.streams=stores+arity;
    s.n=n;s.arity=arity;s.len=len;s.mask=mask;s.ordered=ordered;s.observe=observe;
    s.active=n<SM?n:SM;s.refillStart=MAX;s.launchSig=11;
    __builtin_memset(cores,0,s.active*sizeof(Core));
    for(u32 i=0;i<s.active;i++){
        cores[i].index=i;cores[i].sig=17;cores[i].finish=NONE;
    }
    s.allocated=n<cap*SM?n:cap*SM;
    for(u32 i=0;i<s.allocated;i++)admit(&cores[i%SM],i/SM,i,1);
    for(u32 i=0;i<s.active;i++){
        chooseAll(&cores[i]);
        if(advance(&cores[i]))s.queue[s.size++]=i;
    }
    for(u32 i=s.size/2;i>0;i--)sift(i-1);
    u32 previous=0;
    while(s.size){
        Core* x=&cores[s.queue[0]];
        u32 t=x->next>>32;
        REQ(t>=previous);previous=t;
        if((u32)x->next<64)retire(x);else issue(x);
        if(!advance(x))s.queue[0]=s.queue[--s.size];
        if(s.size)sift(0);
    }
    for(u32 i=0;i<s.active;i++){
        discard(&cores[i],s.ticks);REQ(!cores[i].nRead);
        s.signature=s.signature*1000003ull+cores[i].sig;
    }
    REQ(s.issues==warps*n*len&&s.exits==n&&s.reads==warps*n*arity&&s.stores==warps*n*stores&&s.ticks>s.lastGrant);
    REQ(!observe||sent==warps*n*s.streams);
    REQ(mix[0]+mix[1]+mix[2]+mix[3]==s.reads);
    REQ(mix[4]+mix[5]+mix[6]+mix[7]==s.stores);
    s.left=s.assigned[0];s.right=s.assigned[1];
    if(!s.replaced)s.refillStart=0;
    s.ns=(125*s.ticks+253)/254;
    REQ(__builtin_offsetof(State,loads)-__builtin_offsetof(State,ticks)==29*sizeof(u64));
    __builtin_memcpy(output,((const unsigned char*)&s)+__builtin_offsetof(State,ticks),sizeof(output));
    return sent;
}
