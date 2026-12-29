/* Standalone browser replay of the small BF16 instruction fragment.
 * No imports, floating point, workload labels, durations or measured clocks.
 * Pass the compiler-generated path program through input() before each call.
 * Compiled with the command in build_duels.sh. All times here are core ticks.
 */
typedef unsigned int U;
typedef unsigned long long Wide;
enum { MAXSM=148, WIDTH=64, WAVES=128, PATHS=256, OPS=65536, IDS=262144,
       BLOCKS=65536, WORDS=1048576, NEVER=0x7fffffffu };
enum { ALU, LOAD, STORE, COPY, SHARED, BARRIER, DRAIN, EXIT };
enum { GROUPED, SERIAL, REFILL };
#define need(condition) do{if(!(condition))__builtin_trap();}while(0)
static U inputWords[WORDS], pos, length;
static U answer[20+MAXSM];
U* input(void){return inputWords;}
U* output(void){return answer;}
static U word(void){need(pos<length);return inputWords[pos++];}

typedef struct {
    U pipe,op,work,bytes,stall,read,write,mask;
} Op;
typedef struct {
    U start,stop;
} Path;
typedef struct {U copies,ids,slots;} Group;
typedef struct {U first,last;} Wave;
static U per, nsm, nwaves, grid, core;
static Wide busrate;
static Op code[OPS];
static Path prog[PATHS];
static U labels[IDS];
static Wave waves[WAVES];
static Group groups[MAXSM*WAVES];
static void parse(U size){
    need(size<=WORDS);
    length=size;pos=0;
    per=word();nsm=word();grid=word();core=word();
    U bus=word(),mem=word(),n=word();
    nwaves=word();
    need(per>=4&&per<=32&&per%4==0&&nsm>0&&nsm<=MAXSM);
    need(grid>0&&grid<=BLOCKS&&core>0&&core<=10000000);
    need(bus>=8&&bus<=32768&&mem>0&&mem<=10000000);
    need(n>0&&n<=PATHS&&nwaves>0&&nwaves<=WAVES);
    busrate=(Wide)(bus/8)*2*mem;
    U pc=0;
    for(U k=0;k<n;k++){
        U count=word();need(count>0&&count<=OPS-pc);
        prog[k]=(Path){pc,pc+count};
        for(U i=0;i<count;i++){
            Op *o=&code[pc++];
            o->pipe=word();o->op=word();o->work=word();o->bytes=word();
            o->stall=word();o->read=word();o->write=word();o->mask=word();
            need(o->pipe<9&&o->op<=EXIT&&o->work>0&&o->work<=128);
            need(o->bytes<=16384&&(o->pipe==7)==(o->bytes>0));
            need(o->stall>=1&&o->stall<=15&&o->read<=7&&o->write<=7&&o->mask<64);
        }
        need(code[pc-1].op==EXIT);
    }
    U j=0,k=0,seen=0;
    for(U a=0;a<nwaves;a++){
        U g=word(),active=0;
        need(g>0&&g<=nsm);
        waves[a]=(Wave){k,k+g};
        for(U b=0;b<g;b++){
            U copies=word(),q=word();
            need(copies>0&&copies<=nsm-active&&q>0&&q<=WIDTH&&q%per==0&&q<=IDS-j);
            active+=copies;
            groups[k++]=(Group){copies,j,q/per};
            seen+=copies*(q/per);
            for(U v=0;v<q;v++){U z=word();need(z<n);labels[j++]=z;}
        }
        if(a+1<nwaves)need(active==nsm);
    }
    need(pos==length&&seen==grid);
}

typedef struct {
    U left, due, async, arrivals, fresh, live;
} Slot;
typedef struct Core Core;
typedef struct {
    U pc,stop,age,ready,port,idx,parked,gate[6];
    Slot *block;
    Core *unit;
} Warp;
struct Core {
    U copies,count,n,w,live,pipe[37];
    Slot slot[WIDTH/4];
    Warp warp[WIDTH];
};
static Core units[MAXSM];
static U queue[BLOCKS];
static Warp *packets[MAXSM];
static U nr,streaming,issueCount,byteCount,visits,blocks,replaced,first,last,next,opened;
static Wide frontier;
static inline U max(U a,U b){return a>b?a:b;}
static inline U pipeOf(Op *op,U port){
    return op->bytes?32:op->pipe==8?33+port:8*port+op->pipe;
}
static void install(Core *s,U b,U ids,U t){
    Slot *u=s->slot+b;
    *u=(Slot){per,0,0,0,t!=0,1};
    s->count++;
    for(U i=0;i<per;i++){
        U j=b*per+i;
        Warp *x=s->warp+j;
        Path p=prog[labels[ids+i]];
        x->pc=p.start;x->stop=p.stop;x->ready=x->age=t;
        x->port=j%4;x->idx=j;x->parked=0;x->block=u;x->unit=s;
        for(U k=0;k<6;k++)x->gate[k]=0;
    }
}
static inline int older(Warp *a,Warp *b){
    return !b||a->age<b->age||(a->age==b->age&&a->idx<b->idx);
}

static void issue(Warp *x,U t){
    Op *o=code+x->pc;
    Slot *u=x->block;
    Core *s=x->unit;
    U local=t+o->work,done=local;
    s->pipe[pipeOf(o,x->port)]=local;
    if(u->fresh&&!next)next=t;
    issueCount+=s->copies;
    if(o->op==LOAD||o->op==STORE||o->op==COPY){
        U bytes=o->bytes*s->copies;
        need(byteCount+bytes>=byteCount);
        byteCount+=bytes;
        if(streaming){
            Wide now=t*busrate;
            frontier=(now>frontier?now:frontier)+(Wide)bytes*core;
            Wide due=(frontier+busrate-1)/busrate;
            need(due<NEVER);
            done=max(done,(U)due);
        }
        if(o->op==COPY)u->async=max(u->async,done);
    }
    if(o->write<6)x->gate[o->write]=max(x->gate[o->write],done);
    if(o->read<6)x->gate[o->read]=max(x->gate[o->read],local);
    u->due=max(u->due,done);
    x->age=t+1;x->ready=t+o->stall;
    if(++x->pc==x->stop){
        need(u->left&&o->op==EXIT);
        u->left--;x->ready=NEVER;
    }else{
        U mask=code[x->pc].mask;
        while(mask){
            x->ready=max(x->ready,x->gate[__builtin_ctz(mask)]);
            mask&=mask-1;
        }
    }
    if(o->op==BARRIER){
        visits+=s->copies;x->parked=1;
        if(++u->arrivals==per){
            U j=x->idx/per*per;
            for(U i=0;i<per;i++){
                Warp *a=&s->warp[j+i];
                need(a->parked);a->parked=0;
                a->ready=max(a->ready,t+1);
            }
            u->arrivals=0;
        }
    }
}
/* A memory instruction and an ordinary instruction on the same port
 * compete by warp age. One shared pipe wins across the four ports. If a
 * winning copy blocks a later drain, reconsider ordinary grants on its
 * other ports. The only global order left is the order of memory grants. */
static void prepare(Core *s,U t){
    Warp *alu[4]={0},*mem[4]={0};
    for(U j=0;j<s->w;j++){
        Warp *x=s->warp+j;
        if(x->ready>t||x->parked)continue;
        Op *o=code+x->pc;
        U p=x->port;
        if(s->pipe[pipeOf(o,p)]>t)continue;
        if(o->op==DRAIN&&x->block->async>t)continue;
        Warp **a=o->bytes?mem:alu;
        if(older(x,a[p]))a[p]=x;
    }
    Warp *best=0;
    for(U p=0;p<4;p++){
        Warp *x=mem[p];
        if(x&&older(x,alu[p])&&older(x,best))best=x;
    }
    if(best){
        if(code[best->pc].op==COPY){
            for(U p=0;p<4;p++){
                Warp *a=alu[p];
                if(!a||best->port==p||a->block!=best->block||
                   code[a->pc].op!=DRAIN||!older(best,a))continue;
                Warp *alt=0;
                for(U j=p;j<s->w;j+=4){
                    Warp *x=s->warp+j;
                    if(x->ready>t||x->parked)continue;
                    Op *o=code+x->pc;
                    if(o->bytes||s->pipe[pipeOf(o,p)]>t)continue;
                    if(o->op==DRAIN&&(x->block->async>t||x->block==best->block))continue;
                    if(older(x,alt))alt=x;
                }
                alu[p]=alt;
            }
        }
        alu[best->port]=0;
        // Stable insertion orders equal ages by SM index.
        U q=nr++;
        while(q&&packets[q-1]->age>best->age){packets[q]=packets[q-1];q--;}
        packets[q]=best;
    }
    for(U p=0;p<4;p++)if(alu[p])issue(alu[p],t);
}

static U wave(U index,U mode){
    frontier=0;
    U n=0,head=0,tail=0,left=0;
    Wave a=waves[index];
    for(U i=a.first;i<a.last;i++){
        Group g=groups[i];
        U many=mode==GROUPED?1:g.copies;
        for(U r=0;r<many;r++){
            Core *s=units+n++;
            s->copies=mode==GROUPED?g.copies:1;
            for(U j=0;j<37;j++)s->pipe[j]=0;
            s->count=0;s->n=s->live=g.slots;s->w=g.slots*per;
            for(U b=0;b<g.slots;b++)install(s,b,g.ids+b*per,0);
            left+=g.slots;
        }
    }
    if(mode==REFILL)for(U k=1;k<nwaves;k++){
        Wave q=waves[k];
        for(U i=q.first;i<q.last;i++){
            Group g=groups[i];
            for(U r=0;r<g.copies;r++)for(U b=0;b<g.slots;b++)queue[tail++]=g.ids+b*per;
        }
    }
    for(U t=0;;t++){
        need(t<1000000);
        nr=0;
        for(U i=0;i<n;i++){
            Core *s=units+i;
            if(!s->live)continue;
            for(U b=0;b<s->n;b++){
                Slot *u=s->slot+b;
                if(!u->live||u->left||u->due>t)continue;
                need(!u->arrivals&&u->async<=t&&u->due==t);
                if(!first)first=t;
                if(!u->fresh)last=t;
                blocks+=s->copies;
                if(head<tail){
                    replaced++;opened=t;
                    install(s,b,queue[head++],t);
                }else{
                    u->live=0;s->live--;left--;
                }
            }
            if(s->live)prepare(s,t);
        }
        if(!left){
            need(head==tail);
            if(mode==REFILL){
                answer[10]=n;
                for(U i=0;i<n;i++)answer[11+i]=units[i].count;
            }
            return t;
        }
        for(U k=0;k<nr;k++)issue(packets[k],t);
    }
}

void run(U size,U mode,U stream){
    need(mode<=REFILL&&stream<=1);
    parse(size);
    streaming=stream;
    issueCount=byteCount=visits=blocks=replaced=first=last=next=opened=0;
    answer[10]=0;
    U sum=0;
    for(U i=0;i<(mode==REFILL?1:nwaves);i++)sum+=wave(i,mode);
    need(blocks==grid);
    answer[0]=sum;answer[1]=issueCount;answer[2]=byteCount;
    answer[3]=visits;answer[4]=blocks;answer[5]=replaced;
    answer[6]=first;answer[7]=last;answer[8]=next;answer[9]=opened;
}
