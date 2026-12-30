/* Freestanding cooperative scheduling engine. The only inputs are
 * untimed instructions, resource demand fields and the machine.
 * Both the reference JavaScript interpreter and the Lean machine
 * use the same issue priority and integer clock arithmetic.
 */
typedef unsigned int U;
typedef int I;
typedef unsigned long long W;
typedef long long V;
typedef unsigned char Byte;
#define FULL 0xffffffffu
#define HIGH 0x80000000u
#define STRIDE 16777216u
#define REG 152u
#define LANES 32u
#define MAXPC 4096u
#define MAXW 74u
#define MAXT 32u
#define MAXPOST 128u
#define FRAMES 8192u
#define MAXIN 131072u
#define UNKNOWN (-1LL)
#define LANE(m) for(U l=0;l<LANES;l++)if(((m)>>l)&1u)
#define need(condition) do{if(!(condition)){error_at=__LINE__;__builtin_trap();}}while(0)
static volatile U error_at;
static U input_words[MAXIN], pos, length;
static U events[FRAMES][12], report[12+MAXW*13];
static U debug[6];
U *input(void){return input_words;}
U *output(void){return report;}
U *trace(void){return &events[0][0];}
U *context(void){debug[5]=error_at;return debug;}
static U word(void){need(pos<length);return input_words[pos++];}
static U max(U a,U b){return a>b?a:b;}
static U min(U a,U b){return a<b?a:b;}
static U pop(U a){return (U)__builtin_popcount(a);}
static U up(W a,W b){need(b>0&&a/b<=FULL-1);return (U)((a+b-1)/b);}
static U span(U length_,U at,U amount){return at<length_?min(length_-at,amount):0;}
static U here(U rank,U a){return rank*STRIDE+(a&(STRIDE-1));}
static U lo(U x,U y,U z){return x+y+z;}
static W ext(U a,U b,U off){return ((W)b<<32)+a+(W)(V)(I)off;}
static void clear(void *p,U n,Byte value){Byte *a=(Byte*)p;for(U j=0;j<n;j++)a[j]=value;}
/* Some compilers lower fixed initialization to these local functions. */
void *memset(void *p,I v,unsigned long n){clear(p,n,(Byte)v);return p;}
void *memcpy(void *p,const void *src,unsigned long n){
    Byte *a=(Byte*)p;const Byte *b=(const Byte*)src;
    for(U i=0;i<n;i++)a[i]=b[i];
    return p;
}
enum Opcode {OP_move,OP_sel,OP_oneIndex,OP_countbits,OP_trunc,OP_msb,OP_mad,OP_wide,OP_hi,OP_add,OP_lea,OP_shf,OP_prmt,OP_cmp,OP_lut,OP_plut,OP_skip,OP_kill,OP_sync,OP_jump,OP_jumpAny,OP_exit,OP_stop,OP_gather,OP_join,OP_elect,OP_ballot,OP_broadcast,OP_idx,OP_any,OP_Ccommit,OP_Cdivide,OP_Ckeep,OP_Cload,OP_Cnext,OP_Cpiece,OP_Cpost,OP_Csend,OP_Cwait,OP_Cxor,OP_Tall,OP_Talloc,OP_Tand,OP_Tarrive,OP_Tasync,OP_TasyncBar,OP_Tbar,OP_Tdep,OP_Tdrop,OP_Tflush,OP_Tfree,OP_Tget,OP_Tglobal,OP_Tinit,OP_Tlds,OP_Tmatrix,OP_Tmma,OP_Tor,OP_Tprefetch,OP_Tput,OP_Tread,OP_Treduction,OP_TregGet,OP_TregGive,OP_Tsignal,OP_Tstore,OP_Tsts,OP_Ttry,OP_Tunequal,OP_Twait,OP_Cscale,OP_Cwrite,OP_LIMIT};
typedef struct {
    U op,pipe,work,width,ctrl,outs,argc,out[32];
    W guard,args[10];
} Inst;
static Inst code[MAXPC];
static U ncode,end_pc,nregs;
static U lookup[416];
static U addreg(U d){
    need(d<416);
    if(!lookup[d]){need(nregs<REG);lookup[d]=nregs++;}
    return lookup[d];
}
static W operand(void){
    W id=word();id|=(W)word()<<32;
    if(id<2048){U idx=addreg((U)(id>>2));id=4*idx+(id&3);}
    else need((id>>2)-512<=FULL);
    return id;
}
/* Registers are compressed by liveness. Slot zero discards writes to
 * names which are never used as operands. The low halves preserved by
 * Cpiece are valid only until the next write to that register. */
typedef struct {
    V base[REG][LANES];
    I piece[REG];
} Bank;
typedef struct {
    U ready,age,gate[6],cluster,wait,epoch,limit,pending;
    U pc,pcs[LANES],mask,enabled,tag[8],goal[8];
    U port,unit,rank,op,phase,address,check,poll,after;
} Warp;
static V read_(const Bank *b,U l,W id){
    V v=id>=2048?(V)(id>>2)-512:b->base[id>>2][l];
    if(v<0)return UNKNOWN;
    switch(id&3u){
      case 1:return (U)(0u-(U)v);
      case 2:return ~(U)v;
      case 3:return !v;
      default:return v;
    }
}
static U known(const Bank *b,U l,W id){V v=read_(b,l,id);need(v>=0);return (U)v;}
static void write_(Bank *b,U d,U mask_,V value){
    if(!d)return;
    LANE(mask_)b->base[d][l]=value;
}
static U pred(const Bank *b,W id,U mask_){
    if(id==2052)return mask_;
    if(id==2048)return 0;
    U enabled=0;
    LANE(mask_){U p=known(b,l,id);need(p<2);enabled|=p<<l;}
    return enabled;
}
static U shift(U x,U a,U y,U right,U high,U sign,U wide){
    U s=min(a,wide?64:32);
    if(right&&high)return s>=32?(sign&&y>=HIGH?FULL:0):(sign?(U)((I)y>>s):y>>s);
    if(!right&&!high)return s>=32?0:x<<s;
    if(s==0)return right?x:y;
    if(s>=32)return s==64?0:right?y>>(s-32):x<<(s-32);
    return right?(x>>s)|(y<<(32-s)):(y<<s)|(x>>(32-s));
}
static V perm(V a,U ctrl,V b){
    U res=0;
    for(U j=0;j<4;j++){
        U d=ctrl>>(4*j)&15;
        V v=(d&4)?b:a;
        if(v<0)return UNKNOWN;
        U x=((U)v>>(8*(d&3)))&255;
        res|=(d<8?x:(x<128?0u:255u))<<(8*j);
    }
    return res;
}
static U blend(U bits,U a,U b){return (bits&a)|(~bits&b);}
static U lut3(U a,U b,U c,U d){
    U v[8];for(U j=0;j<8;j++)v[j]=0u-((d>>j)&1u);
    return blend(a,blend(b,blend(c,v[7],v[6]),blend(c,v[5],v[4])),
      blend(b,blend(c,v[3],v[2]),blend(c,v[1],v[0])));
}
static U test(V a,V b,U cond){
    switch(cond){
      case 0:return a==b;case 1:return a!=b;case 2:return a<b;
      case 3:return a<=b;case 4:return a>b;case 5:return a>=b;
      default:need(0);return 0;
    }
}
static void arithmetic(Bank *r,const Inst *i,U mask_){
    if(!mask_)return;
    if(i->op==OP_kill){write_(r,i->out[0],mask_,UNKNOWN);return;}
    need(i->argc<=8&&i->outs<=4);
    LANE(mask_){
        V arg[8]={0};
        for(U j=0;j<i->argc;j++)arg[j]=read_(r,l,i->args[j]);
        V a=arg[0],b=arg[1],c=arg[2],d=arg[3],e=arg[4],f=arg[5],g=arg[6],h=arg[7];
        V x=UNKNOWN,y=UNKNOWN,z=UNKNOWN;
        switch(i->op){
          case OP_move:
            need(i->argc==i->outs);
            for(U j=0;j<i->outs;j++)r->base[i->out[j]][l]=arg[j];
            continue;
          case OP_sel:x=c<0?(a==b?a:UNKNOWN):(c?a:b);break;
          case OP_oneIndex:need(a==b);x=c;break;
          case OP_countbits:{
            need(a>=0&&a<=4096);
            U m=a?31-__builtin_clz((U)a):0;
            x=a?((127+m)<<23)+(((U)a-(1u<<m))<<(23-m)):0;
            break;
          }
          case OP_trunc:{
            U exp=(U)a>>23;need(a>=0&&exp<159);
            U q=0x800000u|((U)a&0x7fffff);
            x=exp<127?0:exp>=150?q<<(exp-150):q>>(150-exp);break;
          }
          case OP_msb:x=a?(U)(31-__builtin_clz((U)a)):FULL;break;
          case OP_mad:case OP_hi:case OP_wide:{
            if((a!=0&&b!=0&&(a<0||b<0))||c<0||f<0)break;
            W value=(W)(U)a*(U)b;
            W low=(W)(U)value+(W)c+(W)f;
            x=(U)low;
            if(i->op!=OP_mad&&d>=0){
                y=(U)((value>>32)+(U)d+(low>>32)-(e&&a>=HIGH?(U)b:0u)-(e&&b>=HIGH?(U)a:0u));
                if(i->op==OP_hi)x=y;
            }else if(i->op==OP_hi)x=UNKNOWN;
            break;
          }
          case OP_add:{
            if((a|b|c|d|e)<0)break;
            W t=(W)a+b+d,u=(W)(U)t+c+e;
            x=(U)u;y=t>>32;z=u>>32;break;
          }
          case OP_lea:{
            if((a|b|d|g)<0||(e&&!f&&c<0))break;
            W v=(W)shift(a,d%32,f?(a>=HIGH?FULL:0):(U)c,0,e,0,0)+b+g;
            x=(U)v;y=v>>32;break;
          }
          case OP_shf:if((a|b|c)>=0)x=shift(a,b,c,d,e,f,g);break;
          case OP_prmt:x=perm(a,b,c);break;
          case OP_cmp:{
            if(c==0&&!f){x=y=0;break;}
            if(c==1&&f){x=y=1;break;}
            if((a|b|c)<0)break;
            V left=e?a:(I)a,right=e?b:(I)b;
            x=g&&left==right?h:test(left,right,d);
            if(x>=0)y=1-x;
            break;
          }
          case OP_lut:
            if((a|b|c)>=0){x=lut3(a,b,c,d);y=x!=0||e==1;}
            break;
          case OP_plut:
            if((a|b|c)>=0){U j=(4*a+2*b+c)&31;x=((U)d>>j)&1;y=((U)e>>j)&1;}
            break;
          default:need(0);
        }
        if(i->outs>0)r->base[i->out[0]][l]=x;
        if(i->outs>1)r->base[i->out[1]][l]=y;
        if(i->outs>2)r->base[i->out[2]][l]=z;
    }
}
static void collect(Bank *r,const Inst *i,U g){
    if(!g)return;
    if(i->op==OP_elect){
        U first=1;
        LANE(g){r->base[i->out[0]][l]=first;first=0;}
        return;
    }
    if(i->op==OP_idx){
        U tmp[32];
        LANE(g){
            U from=known(r,l,i->args[1]);
            need(from<32&&((g>>from)&1));
            tmp[l]=known(r,from,i->args[0]);
        }
        LANE(g){
            r->base[i->out[0]][l]=1;
            r->base[i->out[1]][l]=tmp[l];
        }
        return;
    }
    U vote=0,have=0,value=0;
    LANE(g){
        U v=known(r,l,i->args[0]);
        if(i->op==OP_broadcast)need(!have||v==value);
        value=v;have=1;
        if(v)vote|=1u<<l;
    }
    U result=i->op==OP_broadcast?value:i->op==OP_ballot?vote:(vote!=0);
    write_(r,i->out[0],FULL,result);
    if(i->outs>1)write_(r,i->out[1],FULL,vote!=0);
}
static void scalar(Bank *r,Warp *x,const Inst *i,U m,U g){
    U pc=x->pc,op=i->op;
    switch(op){
      case OP_skip:break;
      case OP_stop:need(!g);break;
      case OP_sync:need(!g||g==FULL);break;
      case OP_jumpAny:case OP_jump:case OP_exit:{
        U any=(op==OP_jumpAny&&g)?known(r,0,i->args[0]):pc+1;
        U held=0;
        if(op==OP_jump&&m!=FULL){
            for(U l=0;l<32;l++)if(x->pcs[l]<pc)held=1;
            if(held){
                for(U l=0;l<32;l++){
                    U p=x->pcs[l];
                    need(p==pc||(p<pc&&code[p].op==OP_sync));
                }
            }
        }
        LANE(m){
            U to=any;
            if(op!=OP_jumpAny&&((g>>l)&1)){
                if(op==OP_exit)to=end_pc;
                else if(known(r,l,i->args[1]))to=known(r,l,i->args[0]);
            }
            need((to<ncode||to==end_pc)&&(to>pc||m==FULL||held));
            x->pcs[l]=to;
        }
        return;
      }
      case OP_gather:case OP_join:{
        U j=known(r,0,i->args[0]);
        need(j<8&&g==m);
        if(op==OP_gather){
            U next=known(r,0,i->args[1]);
            need(!x->tag[j]&&next>pc);x->tag[j]=m;x->goal[j]=next;
        }else{
            need(x->tag[j]==m&&x->goal[j]==pc+1);x->tag[j]=0;
        }
        break;
      }
      case OP_elect:case OP_ballot:case OP_any:case OP_broadcast:case OP_idx:
        collect(r,i,g);break;
      default:arithmetic(r,i,g);
    }
    LANE(m)x->pcs[l]=pc+1;
}

typedef struct {U address,count,left,epoch,posted[2],stamp[2];V bytes;} Cell;
typedef struct {U size,bits,epoch,time[2],stamp[2];} Gate;
typedef struct {U fabric,regs,released,stores,last[256];} Sm;
typedef struct {U time,age,id,force;} Pick;
typedef struct {W address;V data;} Entry;
typedef struct {
    Warp warp[MAXT];
    Sm sm[4];
    U alloc[2],matrix[2],port[16],units[148],stamp,drain;
    U scales,claimed,rejected,tiles,grants,logical,external,joins,pending,misses,atoms;
    U ranks,cells;
    Gate gates[65];
    Cell mailbox[256];
    Pick pick;
    Entry memory[16384];
} Worker;
typedef struct {U label,u,row,due;} Panel;
static struct {
    U sx,sy,cx,cy,nx,ny,size,per,warps,n,rows,cols,height,width,terms,salt;
    U fixed,panelA,panelB,sm,core,price,mode,poll,total,cursor;
    U last,heap[MAXW],length,issued;
    W rate,credit;
} G;
static Worker pool[MAXW];
static Bank bank[2048];
static Panel panels[16384];
static Bank *regs(U z,U w){
    U j=z*G.warps+w;
    need(j<2048);return bank+j;
}
static U mix(U key,U shift){return key*2654435761u>>shift;}
static Entry *entry(Worker *s,W address){
    U j=mix((U)address^((U)(address>>32)*37u),18);
    need(address<(1ULL<<44));
    for(U n=0;n<16384;n++,j=(j+1)&16383){
        Entry *e=&s->memory[j];
        if(!e->address){e->address=address+1;e->data=UNKNOWN;}
        if(e->address==address+1)return e;
    }
    need(0);return (Entry*)0;
}
static Cell *cell(Worker *s,U address,U count,U epoch){
    U j=mix(address^(address>>16),24);
    for(U n=0;n<256;n++,j=(j+1)&255){
        Cell *c=&s->mailbox[j];
        if(!c->count){
            need(count>0&&s->cells<256);
            c->address=address;c->count=c->left=count;c->epoch=epoch;s->cells++;
            return c;
        }
        if(c->address==address){need(!count);return c;}
    }
    need(0);return (Cell*)0;
}
static U due(Cell *c){
    U j=c->epoch&1;
    return c->posted[j]==c->epoch?c->stamp[j]:0;
}
typedef struct {
    U ch,ep,n,epochs[MAXPOST],dest,bytes,local,volume;
    U desc,u,row,miss,gate;
    Cell *post[MAXPOST];
} Issue;
static U pay(Worker *s,Issue *r,U a,U n,U debit,U credit,U earlier){
    Cell *c=cell(s,a,0,0);
    need(c->left>=n&&r->n<MAXPOST);
    c->left-=n;c->bytes+=(V)debit-credit;
    need(c->bytes>=0||(earlier&&c->left>0));
    U e=c->epoch+1;
    r->post[r->n]=c;r->epochs[r->n++]=e;
    if(!c->left&&!c->bytes){c->left=c->count;c->epoch=e;}
    return e;
}
static U pay_mask(Worker *s,Issue *r,U mask_,U leaders,U a,U n,U bytes){
    U phase=0;
    for(U k=0;k<G.size;k++)if((mask_>>k)&1){
        U e=pay(s,r,here(leaders?(k&~1u):k,a),n,0,bytes,1);
        need(!phase||e==phase);phase=e;
    }
    need(phase);return phase;
}
static void barrier(Worker *s,Issue *r,Warp *x,U w,U slot,U size,U wait){
    need(slot<=64&&size&&size%32==0&&w<32);
    Gate *f=&s->gates[slot];
    need((!f->size||f->size==size)&&!((f->bits>>w)&1u));
    f->size=size;f->bits|=1u<<w;
    r->ep=f->epoch+1;r->ch=slot;r->gate=1;
    if(pop(f->bits)*32==size){f->bits=0;f->epoch++;}
    if(wait){x->wait=slot;x->epoch=r->ep;}
}
static void values(const Bank *b,const Inst *i,U l,U *result){
    for(U k=0;k<i->argc;k++)result[k]=known(b,l,i->args[k]);
}
static void uniform(const Bank *b,const Inst *i,U mask_,U *v){
    need(mask_);
    U first=__builtin_ctz(mask_);
    values(b,i,first,v);
    for(U k=0;k<i->argc;k++){
        if(i->args[k]>=2048)continue;
        LANE(mask_)need(known(b,l,i->args[k])==v[k]);
    }
}
static U sum3(const U *v){return lo(v[0],v[1],v[2]);}
static void inspect(Worker *s, Bank *b,U w){
    Warp *x=s->warp+w;
    U pc=end_pc,second=end_pc;
    for(U l=0;l<32;l++)pc=min(pc,x->pcs[l]);
    if(pc==end_pc){
        for(U k=0;k<8;k++)need(!x->tag[k]);
        x->pc=pc;return;
    }
    need(pc<ncode);
    if(code[pc].op==OP_sync){
        for(U l=0;l<32;l++)if(x->pcs[l]!=pc)second=min(second,x->pcs[l]);
        if(second<end_pc)pc=second;
    }
    Inst *i=&code[pc];
    U m=0;
    for(U l=0;l<32;l++)m|=(U)(x->pcs[l]==pc)<<l;
    x->pc=pc;x->mask=m;x->enabled=pred(b,i->guard,m);x->op=i->op;
    x->unit=37*x->rank+(i->op==OP_Tread?33:i->width?32:8*(x->port%4)+i->pipe);
    x->check=0;x->after=FULL;
    if(!x->enabled)return;
    if(i->op==OP_Tdep||i->op==OP_Ttry||i->op==OP_Twait){
        U v[10]={0};uniform(b,i,x->enabled,v);
        if(i->op==OP_Tdep){if(!v[0])x->after=v[1];}
        else{
            x->check=1;x->phase=v[3]>>31;x->address=sum3(v);x->poll=i->op==OP_Ttry&&G.poll;
        }
    }
}
static U gate_time(Gate *g,U e){need(g->stamp[e&1]==e);return g->time[e&1];}
static U choose(Worker *s){
    U done=0;Pick best={FULL,FULL,FULL,0};
    for(U w=0;w<G.warps;w++){
        Warp *x=&s->warp[w];
        if(x->pc==end_pc){done++;continue;}
        U time=max(s->stamp,max(x->ready,max(s->port[x->port],s->units[x->unit]))),force=0;
        if(x->epoch){
            Gate *g=s->gates+x->wait;
            if(g->epoch<x->epoch)continue;
            time=max(time,gate_time(g,x->epoch));
        }
        if(x->op==OP_Cwait){
            Gate *g=&s->gates[64];need(x->cluster);
            if(g->epoch<x->cluster)continue;
            time=max(time,gate_time(g,x->cluster));
        }
        if(x->check){
            Cell *c=cell(s,x->address,0,0);
            if((c->epoch&1)==x->phase){if(!x->poll)continue;}
            else if(x->poll)force=time<due(c);
            else time=max(time,due(c));
        }
        if(x->after!=FULL){
            Sm *sm=s->sm+x->rank;
            if(sm->stores>x->after)time=max(time,sm->last[sm->stores-x->after-1]);
        }
        if(time<best.time||(time==best.time&&x->age<best.age))best=(Pick){time,x->age,w,force};
    }
    s->pick=best;need(best.id!=FULL||done==G.warps);
    return best.id!=FULL;
}
static void signals(Worker *s,Bank *b,const Inst *i,Issue *r,U g){
    U addr[32],cost[32],count[32],used=0,v[10]={0};
    LANE(g){
        values(b,i,l,v);U a=sum3(v),k=0;
        while(k<used&&(addr[k]!=a||cost[k]!=v[3]))k++;
        if(k==used){addr[k]=a;cost[k]=v[3];count[k]=0;used++;}
        count[k]++;
    }
    for(U k=0;k<used;k++){
        U e=pay(s,r,addr[k],count[k],count[k]*cost[k],0,1);
        if(!k){r->ch=addr[k];r->ep=e;}
    }
}
static void sectors(Issue *r,const W *list,U n,U width){
    W uniq[160];U used=0;
    need(width>0&&width<=128);
    for(U j=0;j<n;j++){
        W a=list[j],last=(a+width-1)/32;
        need(a<(1ULL<<48));
        for(W q=a/32;q<=last;q++){
            U k=0;
            while(k<used&&uniq[k]!=q)k++;
            if(k==used){need(used<160);uniq[used++]=q;}
        }
    }
    r->local=r->bytes=32*used;
}
static void lane_service(Worker *s,Bank *b,const Inst *i,Issue *r,U w,U g){
    U op=i->op,n=0,v[10]={0},same=1,first=0,have=0;
    W address[32];
    LANE(g){
        if(op==OP_Tput){
            for(U k=0;k<4;k++)v[k]=known(b,l,i->args[k]);
        }else values(b,i,l,v);
        U a=sum3(v);
        switch(op){
          case OP_Tglobal:{
            W global=ext(v[0],v[1],v[2]);need(!(global%4));
            address[n++]=global;b->base[i->out[0]][l]=0x3f800000u;break;
          }
          case OP_Tasync:{
            U width=v[0],at=sum3(v+4);
            W global=ext(v[1],v[2],v[3]);
            need(width&&width<=128&&!(width%4)&&!(global%width)&&!(at%width));
            address[n++]=global;
            for(U offset=0;offset<width;offset+=4)entry(s,at+offset)->data=0x3f800000u;
            break;
          }
          case OP_Tget:case OP_Tput:{
            U length_=v[3];need(a%4==0&&a+4<=length_);
            W at=(1ULL<<36)+(W)w*32*length_+(W)a*32+4*l;
            address[n++]=at;
            Entry *e=entry(s,at);
            if(op==OP_Tget)b->base[i->out[0]][l]=e->data;
            else{e->data=read_(b,l,i->args[4]);if(e->data<0)r->ch++;}
            break;
          }
          case OP_Tsts:{
            need(v[3]&&!(a%v[3]));
            for(U j=0;j<n;j++)if(address[j]==a)need(entry(s,a)->data==v[4]);
            entry(s,a)->data=v[4];address[n++]=a;break;
          }
          case OP_Tlds:{
            need(v[3]&&!(a%v[3]));
            for(U j=0;j<i->outs;j++)b->base[i->out[j]][l]=entry(s,a+4*j)->data;
            break;
          }
          case OP_Tmatrix:case OP_Cwrite:break;
          case OP_Tall:same&=v[0]==1;break;
          case OP_Tunequal:
            need(!have||first==v[0]);have=1;first=v[0];break;
          default:need(0);
        }
    }
    if(op==OP_Tall)write_(b,i->out[0],FULL,same);
    if(op==OP_Tunequal){write_(b,i->out[0],g,0);write_(b,i->out[1],g,first);}
    if(op==OP_Tget||op==OP_Tput||op==OP_Tglobal||op==OP_Tasync)sectors(r,address,n,i->width);
}
static void service(Worker *s,Bank *b,Warp *x,const Inst *i,Issue *r,U g,U w,U force,I piece){
    U op=i->op,rank=x->rank,owner=rank>>1,peer=rank^1u,lanes=pop(g);
    Sm *sm=&s->sm[rank];
    if(op==OP_Tlds||op==OP_Tsts||op==OP_Tmatrix||op==OP_Cwrite||op==OP_Tread||
       op==OP_Tand||op==OP_Tor||op==OP_Cxor||op==OP_Csend)r->local=lanes*i->width;
    if(op==OP_Tget||op==OP_Tput||op==OP_Tasync||op==OP_Tglobal||
       op==OP_Tlds||op==OP_Tsts||op==OP_Tmatrix||op==OP_Cwrite||op==OP_Tall||op==OP_Tunequal){
        lane_service(s,b,i,r,w,g);return;
    }
    if(op==OP_Tsignal){signals(s,b,i,r,g);return;}
    U v[10]={0};uniform(b,i,g,v);
    U a=sum3(v);
    switch(op){
      case OP_Tbar:case OP_Tarrive:
        need(g==FULL&&v[0]<16);
        barrier(s,r,x,w,v[0]+16*rank,v[1],op==OP_Tbar);break;
      case OP_TregGet:case OP_TregGive:{
        U target=v[0],start=v[1],threads=v[2];
        U prev=x->limit?x->limit:start,held=sm->regs?sm->regs:start*threads;
        need(g==FULL&&target%8==0&&start%8==0&&target<=256&&held>=32*prev&&held<=65536);
        U ask=held-32*prev+32*target,ok=ask<=65536;
        if(op==OP_TregGet)write_(b,i->out[0],g,ok);else need(target<=prev&&ok);
        if(ok){sm->regs=ask;x->limit=target;}break;
      }
      case OP_Tinit:{
        U count=1048576-v[3]/2;
        need(!(v[3]&1)&&count>0&&count<1048576&&v[4]==v[3]*1024&&!(a&7));
        cell(s,a,count,0);r->ch=a;break;
      }
      case OP_TasyncBar:
        r->ep=pay(s,r,a,lanes,0,0,0);r->ch=a;break;
      case OP_Ttry:case OP_Twait:{
        Cell *c=cell(s,a,0,0);
        U phase=(c->epoch&1)!=(v[3]>>31),ok=phase&&!force;
        need(ok||(G.poll&&op==OP_Ttry));
        r->ep=c->epoch+!phase;r->ch=a;r->miss=!ok;
        write_(b,i->out[0],g,ok);break;
      }
      case OP_Talloc:
        need(!s->alloc[owner]&&lanes==1&&v[0]&&v[0]<=16);
        s->alloc[owner]=1;write_(b,i->out[0],g,1);write_(b,i->out[1],g,0);break;
      case OP_Tfree:
        need(!sm->released&&s->alloc[owner]);
        sm->released=1;s->alloc[owner]=!s->sm[peer].released;break;
      case OP_Treduction:write_(b,i->out[0],g,v[0]);break;
      case OP_Tread:
        for(U j=0;j<i->outs;j++)write_(b,i->out[j],g,UNKNOWN);
        break;
      case OP_Tor:case OP_Tand:{
        Entry *mem=entry(s,a);U prev=mem->data<0?0:(U)mem->data;
        mem->data=op==OP_Tor?prev|v[3]:prev&v[3];break;
      }
      case OP_Cpiece:case OP_Ckeep:{
        U dst=i->out[0];
        need(i->outs==1&&(op==OP_Ckeep||g==FULL));
        LANE(g){
            V old=b->base[dst][l];
            b->base[dst][l]=op==OP_Ckeep?(old<0?piece:old&65535):
              old<0?UNKNOWN:(old&0xffff0000u)|(v[0]&65535);
        }
        if(op==OP_Cpiece)b->piece[dst]=v[0]&65535;
        break;
      }
      case OP_Cdivide:{
        U shift_=v[1]==0x3f800000u?0:v[1]==0x3f000000u?1:
          G.width==64&&v[1]==0x3e800000u?2:3;
        need(v[0]<=0x45800000u&&(!v[0]||!shift_||(shift_<3&&v[0]>=0x3f800000u)));
        write_(b,i->out[0],g,v[0]?v[0]-(shift_<<23):0);break;
      }
      case OP_Cpost:{
        need(g==FULL);
        barrier(s,r,x,w,64,G.warps*32,0);
        x->cluster++;need(r->ep==x->cluster);break;
      }
      case OP_Cwait:
        need(g==FULL&&x->cluster);r->ep=x->cluster;r->ch=64;break;
      case OP_Cnext:{
        U dst=v[0],address=v[1];
        need(!rank&&address<STRIDE&&dst<STRIDE&&!s->rejected);
        r->ep=pay_mask(s,r,(1u<<G.size)-1,0,address,0,16);r->ch=address;
        U ok=G.cursor<G.total,tx=G.cx*(G.cursor%G.nx),ty=G.cy*(G.cursor/G.nx);
        if(ok){G.cursor++;s->tiles++;}else s->rejected=1;
        for(U j=0;j<G.size;j++){
            U t=here(j,dst);
            entry(s,t+8)->data=(G.salt?FULL-1:0)+ok;
            entry(s,t+12)->data=UNKNOWN;
            entry(s,t)->data=ok?(V)tx:UNKNOWN;entry(s,t+4)->data=ok?(V)ty:UNKNOWN;
        }
        break;
      }
      case OP_Cload:{
        U dst=v[0],address=v[1],u=v[2],row=v[3],desc=v[5],mc=v[7];
        if(G.fixed){
            /* Each rank receives its own activation and weight panel.
             * One of the scale descriptors is multicast to both ranks.
             * The byte count charged to the link and the bytes consumed
             * by the destination barriers are different quantities. */
            need(dst/STRIDE==rank&&address<STRIDE&&v[6]==0xfe00);
            need(desc==64||desc==256||desc==448||desc==640);
            need(mc==(desc==640?3u<<16:0));
            U volume=desc<448?16384:512;
            r->ep=pay(s,r,address,0,0,volume*(mc?2:1),1);r->ch=address;
            r->dest=1u<<rank;r->volume=volume*(mc?2:1);r->desc=desc;r->row=row;
            U major=(desc==64||desc==448)?G.rows:G.cols;
            if(desc<448){
                need(v[4]==0);r->u=u;
                r->bytes=span(major,row,128)*span(G.terms,u,128);
            }else{
                need(u==0);r->u=v[4];
                r->bytes=row<up(major,128)&&v[4]<up(G.terms,128)?512:0;
            }
            break;
        }
        need(address/STRIDE==(rank&~1u)&&dst/STRIDE==rank&&v[6]==0xfe00&&!v[4]&&(desc==128||desc==384));
        U volume=desc==128?G.panelA:G.panelB;
        U dest=mc?(mc>>16):(1u<<rank);need((dest>>rank)&1);
        r->ep=pay_mask(s,r,dest,1,address,0,volume);r->ch=address;
        r->dest=dest;r->volume=volume;r->desc=desc;r->u=u;r->row=row;
        r->bytes=span(desc==128?G.rows:G.cols,row,volume/128)*span(G.terms,u,128);break;
      }
      case OP_Ccommit:{
        U bits=v[2];need(!(rank&1)&&!v[1]&&((bits>>rank)&1)&&bits<(1u<<G.size));
        r->ep=pay_mask(s,r,bits,0,v[0],1,0);r->ch=v[0];break;
      }
      case OP_Csend:{
        U dst=v[0],address=v[1];
        need(lanes==1&&!(rank&1)&&dst/STRIDE==rank+1&&address==here(rank+1,72));
        r->ep=pay(s,r,address,0,0,4,1);r->ch=address;entry(s,dst)->data=v[2];break;
      }
      case OP_Cxor:{
        need(lanes==1&&a==here(rank,80));
        Entry *e=entry(s,a);e->data=(U)e->data^v[3];break;
      }
      case OP_Tstore:{
        if(G.fixed){
            need(v[3]==832&&v[4]==65024);
            r->bytes=2*span(G.rows,v[2],128)*span(G.cols,v[1],32);
            r->volume=8192;r->dest=1u<<rank;break;
        }
        need(!v[3]&&v[4]==1664&&v[5]==65024);
        U row=G.width==64?v[1]:v[2],col=G.width==64?v[2]:v[1];
        r->bytes=2*span(G.rows,row,G.height/2)*span(G.cols,col,G.height/8);
        r->volume=G.height*G.height/8;r->dest=1u<<rank;break;
      }
      case OP_Cscale:need(G.fixed&&!rank);break;
      case OP_Tdrop:case OP_Tmma:case OP_Tflush:case OP_Tdep:case OP_Tprefetch:break;
      default:need(0);
    }
}
static Panel *panel(U d,U u,U row){
    U j=mix(d^(u*8191u)^(row*37u),18);
    for(U k=0;k<16384;k++,j=(j+1)&16383){
        Panel *p=panels+j;
        if(!p->label||(d==p->label&&u==p->u&&row==p->row))return p;
    }
    need(0);return (Panel*)0;
}
static U complete(Worker *s,Warp *x,Issue *r,U op,U t,U port_end){
    U done=port_end;
    if(r->bytes&&G.mode){
        Panel *p=(G.mode==2&&op==OP_Cload)?panel(r->desc,r->u,r->row):(Panel*)0;
        if(p&&p->label){
            s->joins++;s->pending+=t<p->due;done=max(done,p->due);
        }else{
            W at=(W)t*G.rate;
            G.credit=(G.credit>at?G.credit:at)+(W)r->bytes*G.core;
            need(G.credit<(1ULL<<53));
            U paid=up(G.credit,G.rate);
            done=max(done,paid);s->external+=r->bytes;
            if(p)*p=(Panel){r->desc,r->u,r->row,paid};
        }
    }
    if(r->volume){
        U start=t;
        for(U j=0;j<G.size;j++)if((r->dest>>j)&1)start=max(start,s->sm[j].fabric);
        U finish=start+(r->volume+127)/128;
        done=max(done,finish);
        for(U j=0;j<G.size;j++)if((r->dest>>j)&1)s->sm[j].fabric=finish;
        if(op==OP_Tstore){
            Sm *sm=&s->sm[x->rank];
            need(sm->stores<256);sm->last[sm->stores++]=done;
        }
    }
    if(op==OP_Tasync)x->pending=max(x->pending,done);
    if(op==OP_TasyncBar)done=max(done,x->pending);
    U k=x->rank/2;
    if(op==OP_Cscale){
        s->scales=max(s->scales,t)+up(512,128);
        done=max(done,s->scales);
    }
    if(op==OP_Tmma){
        if(G.fixed)s->matrix[k]=max(s->matrix[k],s->scales);
        need(!(x->rank&1));s->matrix[k]=max(s->matrix[k],t)+G.price;
        done=s->matrix[k];s->atoms++;
    }
    if(op==OP_Ccommit)done=max(s->matrix[k],t+1);
    for(U j=0;j<r->n;j++){
        Cell *c=r->post[j];
        U phase=r->epochs[j],idx=phase&1;
        c->stamp[idx]=c->posted[idx]==phase?max(c->stamp[idx],done):done;
        c->posted[idx]=phase;
    }
    if(r->gate){
        Gate *gate=s->gates+r->ch;
        gate->time[r->ep&1]=t+1;gate->stamp[r->ep&1]=r->ep;
    }
    s->misses+=r->miss;
    return done;
}
static void issue(U z,U *event){
    Worker *s=&pool[z];Pick choice=s->pick;
    U w=choice.id,t=choice.time;
    need(w<G.warps);
    Warp *x=&s->warp[w];Bank *b=regs(z,w);
    U pc=x->pc,m=x->mask,g=x->enabled;
    Inst *i=code+pc;U op=i->op,ctrl=i->ctrl,port=x->port,unit=x->unit;
    debug[0]=z;debug[1]=w;debug[2]=pc;debug[3]=t;debug[4]=G.issued;
    Issue r;
    r.ch=r.ep=r.n=r.dest=r.bytes=r.local=r.volume=0;
    r.desc=r.u=r.row=r.miss=r.gate=0;
    x->epoch=0;
    I piece=b->piece[i->out[0]];
    if(g)for(U j=0;j<i->outs;j++)b->piece[i->out[j]]=-1;
    if(op<OP_Ccommit)scalar(b,x,i,m,g);
    else{
        LANE(m)x->pcs[l]=pc+1;
        if(g)service(s,b,x,i,&r,g,w,choice.force,piece);
    }
    U quantum=max(i->work,up(r.local,op==OP_Tread?512:128));
    U port_end=t+quantum,done=g?complete(s,x,&r,op,t,port_end):port_end;
    U wr=(ctrl>>5)&7,rd=(ctrl>>8)&7;
    need(wr!=6&&rd!=6);
    if(wr<6)x->gate[wr]=max(x->gate[wr],done);
    if(rd<6)x->gate[rd]=max(x->gate[rd],port_end);
    inspect(s,b,w);
    U release=t+max(1,ctrl&15);
    U waits=x->pc<ncode?code[x->pc].ctrl>>11:0;
    for(U j=0;j<6;j++)if((waits>>j)&1)release=max(release,x->gate[j]);
    x->ready=release;x->age=t+1;
    s->stamp=t;s->drain=max(s->drain,done);s->port[port]=t+1;s->units[unit]=port_end;
    need(s->logical<=FULL-r.bytes);
    s->logical+=r.bytes;s->grants++;
    if(event){
        U row[12]={z,w,pc,m,g,r.ch,r.ep,t,done,release,r.bytes,port_end};
        for(U j=0;j<12;j++)event[j]=row[j];
    }
}
static void parse_program(void){
    ncode=word();end_pc=ncode+1;
    need(ncode>0&&ncode<MAXPC);
    nregs=1;
    clear(lookup,sizeof lookup,0);
    for(U j=400;j<=408;j++)addreg(j);
    for(U pc=0;pc<ncode;pc++){
        Inst *i=code+pc;i->op=word();i->pipe=word();i->work=word();i->width=word();i->ctrl=word();
        need(i->op<OP_LIMIT&&i->pipe<8&&i->work>0&&i->work<=8&&i->width<=128);
        i->guard=operand();i->outs=word();i->argc=word();
        need(i->outs<=32&&i->argc<=10);
        i->out[0]=0;
        for(U j=0;j<i->outs;j++){i->out[j]=word();need(i->out[j]<416);}
        for(U j=0;j<i->argc;j++)i->args[j]=operand();
    }
    need(pos==length);
    for(U pc=0;pc<ncode;pc++){
        Inst *i=code+pc;
        for(U j=0;j<i->outs;j++)i->out[j]=i->out[j]<400?lookup[i->out[j]]:0;
    }
}
static U spawn(U z){
    Worker *s=pool+z;clear(s,sizeof *s,0);
    U a=G.cx*(z%G.nx),b=G.cy*(z/G.nx);
    if(G.fixed){
        a=b=0;s->tiles=up(G.total-z,G.n);s->rejected=1;
    }else s->tiles=1;
    for(U k=0;k<G.size;k++){
        cell(s,here(k,72),1,1-k%2);
        entry(s,here(k,80))->data=0;if(!G.fixed)entry(s,here(k,92))->data=0;
    }
    for(U w=0;w<G.warps;w++){
        Warp *x=s->warp+w;
        Bank *r=regs(z,w);clear(r,sizeof *r,255);
        U rank=w/G.per;
        x->rank=rank;x->port=rank*4+w%G.per%4;
        for(U l=0;l<32;l++){
            U values_[9]={w%G.per*32+l,0,0,a+rank%G.cx,b+rank/G.cx,G.fixed?z:0,l,(1u<<l)-1,rank};
            for(U j=0;j<(G.fixed?8u:9u);j++)r->base[lookup[400+j]][l]=values_[j];
        }
        inspect(s,r,w);
    }
    need(choose(s));
    return s->pick.time*G.n+z;
}
/* A nonzero slot ceiling restricts concurrent groups only. All
 * operations keep the original chip-wide rate and frequency. */
void startCapped(U words,U slots,U fixed){
    need(words<=MAXIN);pos=0;length=words;error_at=0;
    clear(&G,sizeof G,0);
    G.sm=word();G.core=word();U bus=word(),mem=word();
    G.rate=(W)(bus/8)*2*mem;
    G.sx=word();G.sy=word();G.cx=word();G.cy=word();
    G.per=word();G.rows=word();G.cols=word();G.terms=word();G.height=word();G.width=word();
    W dense=word();dense|=(W)word()<<32;
    G.salt=word();G.mode=word();G.poll=word();
    need(G.sm>0&&G.sm<=148&&G.core>0&&G.core<=10000000&&G.rate>0&&G.rate<100000000000ULL);
    need(G.sx>0&&G.sx<=256&&G.sy>0&&G.sy<=256&&G.cx>=2&&G.cx<=4&&G.cy>=1&&G.cy<=2);
    G.fixed=fixed;
    need(!(G.sx%G.cx)&&!(G.sy%G.cy));
    if(fixed)need(fixed==1&&G.per==6&&G.cx==2&&G.cy==1&&G.width==256&&
        G.height==256&&G.cols==2048&&G.terms==4096&&G.rows>0&&G.rows<=8192);
    else need(G.per==8||G.per==12);
    G.nx=G.sx/G.cx;G.ny=G.sy/G.cy;G.total=G.nx*G.ny;G.size=G.cx*G.cy;G.warps=G.per*G.size;
    G.n=min(G.total,G.sm/G.size);
    if(slots)G.n=min(slots,G.n);
    G.cursor=fixed?G.total:G.n;
    need(G.n>0&&G.n<=MAXW&&G.n*G.warps<=2048&&G.warps<=MAXT&&(G.size==2||G.size==4));
    need((G.height==128||G.height==256)&&(G.width==64||G.width==128||fixed)&&G.terms>0&&!(G.terms%32));
    need(dense>0&&dense<=(1ULL<<53)&&G.mode<=2&&G.salt<=1&&G.poll<=1&&G.total<=1024);
    G.price=up((W)G.height*G.width*32*G.sm*G.core*1000,dense);
    G.panelA=G.height*128/(G.width==64?2:G.size);G.panelB=8192/(G.width==64?G.size:1);
    if(G.mode==2)clear(panels,sizeof panels,0);
    parse_program();
    for(U z=0;z<G.n;z++){
        U v=spawn(z),j=G.length++;
        while(j>0&&v<G.heap[(j-1)/2]){G.heap[j]=G.heap[(j-1)/2];j=(j-1)/2;}
        G.heap[j]=v;
    }
}
void start(U words){startCapped(words,0,0);}
static void finish(void){
    U ticks=0,events_=0,volume=0,external=0,joins=0,pending=0,atoms=0,tiles=0;
    for(U z=0;z<G.n;z++){
        Worker *s=pool+z;
        need(s->rejected&&s->atoms==s->tiles*(G.terms/32)*(G.size/2));
        U matrix=0,fabric=0;
        for(U j=0;j<65;j++)need(!s->gates[j].bits);
        for(U j=0;j<256;j++)need(s->mailbox[j].left==s->mailbox[j].count&&!s->mailbox[j].bytes);
        for(U j=0;j<G.size;j++){
            need(!s->alloc[j/2]&&s->sm[j].released);
            matrix=max(matrix,s->matrix[j/2]);fabric=max(fabric,s->sm[j].fabric);
        }
        U t=max(s->stamp+1,s->drain);
        ticks=max(ticks,t);events_+=s->grants;
        need(volume<=FULL-s->logical);
        volume+=s->logical;external+=s->external;joins+=s->joins;
        pending+=s->pending;atoms+=s->atoms;tiles+=s->tiles;
        U row[13]={t,up((W)t*1000000,G.core),s->grants,s->logical,s->misses,G.price,
                   matrix,fabric,s->external,s->joins,s->pending,s->atoms,s->tiles};
        for(U j=0;j<13;j++)report[12+13*z+j]=row[j];
    }
    need(G.cursor==G.total&&tiles==G.total&&events_==G.issued&&external<=volume);
    need((W)external*G.core<=G.credit&&G.credit<=(W)ticks*G.rate);
    U result[12]={G.n,ticks,up((W)ticks*1000000,G.core),events_,volume,external,
                  joins,pending,(U)G.credit,(U)(G.credit>>32),atoms,tiles};
    for(U j=0;j<12;j++)report[j]=result[j];
}
U run(U cap,U emit){
    need(cap&&(!emit||cap<=FRAMES));
    U steps=0;
    while(G.length&&steps<cap){
        U k=G.heap[0],z=k%G.n,v;
        Worker *s=&pool[z];
        need(k>=G.last&&s->pick.time==k/G.n&&G.issued<G.total*200000u);
        G.last=k;
        issue(z,emit?events[steps]:(U*)0);
        steps++;G.issued++;
        if(choose(s)){
            need(s->pick.time<FULL/G.n);
            v=s->pick.time*G.n+z;
        }else{
            v=G.heap[--G.length];
            if(!G.length)break;
        }
        U j=0;
        while(2*j+1<G.length){
            U c=2*j+1;
            if(c+1<G.length&&G.heap[c+1]<G.heap[c])c++;
            if(G.heap[c]>=v)break;
            G.heap[j]=G.heap[c];j=c;
        }
        G.heap[j]=v;
    }
    if(!G.length)finish();
    return steps;
}
