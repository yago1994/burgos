#include <math.h>
// grid[z][y][x] solid; returns 1 if the cell can see out of the box in some direction
static int NX,NY,NZ; static const unsigned char*G;
static inline int solid(int x,int y,int z){return G[(z*NY+y)*NX+x];}
int sees(const float*D,int nd,float x,float y,float z){
  for(int k=0;k<nd;k++){float px=x,py=y,pz=z,dx=D[3*k],dy=D[3*k+1],dz=D[3*k+2];int first=1;
    for(;;){px+=dx;py+=dy;pz+=dz;int a=(int)floorf(px),b=(int)floorf(py),c=(int)floorf(pz);
      if(a<0||c<0||b<0||a>=NX||b>=NY||c>=NZ)return 1; if(solid(a,b,c)){break;} first=0;}}
  return 0;}
// boxes: n x 6 ints (x0,y0,z0,x1,y1,z1) exclusive ends. out[n]
void parts(const unsigned char*g,int nx,int ny,int nz,const int*B,int n,const float*D,int nd,unsigned char*out){
  G=g;NX=nx;NY=ny;NZ=nz;
  for(int i=0;i<n;i++){const int*b=B+6*i;out[i]=0;
    for(int z=b[2]-1;z<=b[5]&&!out[i];z++)for(int y=b[1]-1;y<=b[4]&&!out[i];y++)for(int x=b[0]-1;x<=b[3]&&!out[i];x++){
      int ex=(x<b[0]||x>=b[3])+(y<b[1]||y>=b[4])+(z<b[2]||z>=b[5]); if(ex!=1)continue; if(y<b[1])continue;
      if(x<0||z<0||y<0||x>=nx||y>=ny||z>=nz){out[i]=1;break;}
      if(solid(x,y,z))continue; if(sees(D,nd,x+.5f,y+.5f,z+.5f))out[i]=1;}}}
void pts(const unsigned char*g,int nx,int ny,int nz,const float*P,int n,const float*D,int nd,unsigned char*out){
  G=g;NX=nx;NY=ny;NZ=nz;for(int i=0;i<n;i++){int a=P[3*i],b=P[3*i+1],c=P[3*i+2];out[i]=(b>=ny)||(!solid(a,b,c)&&sees(D,nd,P[3*i],P[3*i+1],P[3*i+2]));}}
