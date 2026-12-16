/** Minimal 2D spatial hash for placement and collision/spacing checks. */
export type Point2D={x:number;z:number};

export class SpatialHash2D<T extends Point2D>{
  private readonly cells=new Map<string,T[]>();

  readonly cellSize:number;

  constructor(cellSize:number){
    this.cellSize=cellSize;
    if(!Number.isFinite(cellSize)||cellSize<=0)throw new Error("SpatialHash2D cellSize must be a positive finite number.");
  }

  private key(x:number,z:number):string{
    return Math.floor(x/this.cellSize)+":"+Math.floor(z/this.cellSize);
  }

  insert(point:T):void{
    const key=this.key(point.x,point.z);
    const bucket=this.cells.get(key)??[];
    bucket.push(point);
    this.cells.set(key,bucket);
  }

  /** Returns candidates from neighbouring cells; callers apply their own exact spacing rule. */
  nearby(x:number,z:number,neighbourCells=1):T[]{
    if(!Number.isInteger(neighbourCells)||neighbourCells<0)
      throw new Error("SpatialHash2D neighbourCells must be a non-negative integer.");
    const gx=Math.floor(x/this.cellSize),gz=Math.floor(z/this.cellSize);
    const found:T[]=[];
    for(let dx=-neighbourCells;dx<=neighbourCells;dx++){
      for(let dz=-neighbourCells;dz<=neighbourCells;dz++){
        const bucket=this.cells.get((gx+dx)+":"+ (gz+dz));
        if(bucket)found.push(...bucket);
      }
    }
    return found;
  }

  hasWithinDistance(x:number,z:number,distance:number,neighbourCells=Math.ceil(distance/this.cellSize)):boolean{
    if(!Number.isFinite(distance)||distance<0)
      throw new Error("SpatialHash2D distance must be a non-negative finite number.");
    const squared=distance*distance;
    return this.nearby(x,z,neighbourCells).some(point=>
      (x-point.x)**2+(z-point.z)**2<squared
    );
  }

  get size():number{
    let count=0;
    for(const bucket of this.cells.values())count+=bucket.length;
    return count;
  }
}
