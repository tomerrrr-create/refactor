import { polyrhythmRingIndex } from './simulations/polyrhythm.js';
import { hexToRgb } from './colors.js';

const wrap = (offset,length) => ((offset % length) + length) % length;
let underlay;

function drawRasterUnderlay(ctx,width,height,n,board,colors,gold,motion) {
    if (!underlay || underlay.n!==n) {
        const canvas=ctx.canvas.ownerDocument.createElement('canvas');
        canvas.width=canvas.height=n;
        const layer=canvas.getContext('2d');
        const bitmap=layer.createImageData(n,n);
        bitmap.data.fill(255);
        underlay={n,canvas,layer,bitmap};
    }
    const {canvas,layer,bitmap}=underlay;
    const data=bitmap.data, count=colors.length;
    for (let i=0,j=0; i<board.length; i++,j+=4) {
        const tile=board[i], to=tile.isGold?gold:colors[wrap(tile.k,count)];
        if (motion.moving[i] && !tile.isGold) {
            const from=colors[wrap(motion.colors[i],count)];
            data[j]=(from[0]+to[0]+1)>>1;
            data[j+1]=(from[1]+to[1]+1)>>1;
            data[j+2]=(from[2]+to[2]+1)>>1;
        } else {
            data[j]=to[0];
            data[j+1]=to[1];
            data[j+2]=to[2];
        }
    }
    layer.putImageData(bitmap,0,0);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(canvas,0,0,width,height);
}

export function createPolyrhythmMotion(n, board) {
    const colors = Int32Array.from(board,tile=>tile.k);
    const moving = new Uint8Array(colors.length);
    const swaps = [], rings = [];
    return {
        colors,moving,swaps,rings,
        swap(first,second) {
            if (colors[first] === colors[second]) return;
            moving[first] = moving[second] = 1;
            swaps.push([first,second]);
        },
        ring(topLeft,side,steps) {
            const length = 4 * side, shift = steps % length;
            if (!shift) return;
            let changes = false;
            for (let i = 0; i < length && !changes; i++) {
                changes = colors[polyrhythmRingIndex(n,topLeft,side,i)] !==
                    colors[polyrhythmRingIndex(n,topLeft,side,wrap(i+shift,length))];
            }
            if (!changes) return;
            for (let i = 0; i < length; i++) moving[polyrhythmRingIndex(n,topLeft,side,i)] = 1;
            rings.push({topLeft,side,length,shift});
        }
    };
}

export function drawPolyrhythmMotion(ctx, width, height, gap, n, board, palette, gold, motion) {
    const cell = (width - (n - 1) * gap) / n;
    const pitch = cell + gap;
    const color = rank => palette[wrap(rank,palette.length)];
    const colors=palette.map(hexToRgb);
    if (!gap) drawRasterUnderlay(ctx,width,height,n,board,colors,hexToRgb(gold),motion);
    else {
        ctx.fillStyle='#000000';
        ctx.fillRect(0,0,width,height);
        for (let i=0;i<board.length;i++) {
            const tile=board[i];
            let shade=tile.isGold?gold:color(tile.k);
            if (motion.moving[i] && !tile.isGold) {
                const from=colors[wrap(motion.colors[i],colors.length)];
                const to=colors[wrap(tile.k,colors.length)];
                shade=`rgb(${to.map((channel,j)=>(channel+from[j]+1)>>1).join(',')})`;
            }
            ctx.fillStyle = shade;
            ctx.fillRect((i%n)*pitch,Math.floor(i/n)*pitch,cell,cell);
        }
    }

    function drawBetween(source,from,to,fraction,offsetX=0,offsetY=0) {
        const x = from%n*(1-fraction) + to%n*fraction + offsetX;
        const y = Math.floor(from/n)*(1-fraction) + Math.floor(to/n)*fraction + offsetY;
        ctx.fillStyle = color(motion.colors[source]);
        ctx.fillRect(x*pitch,y*pitch,cell,cell);
    }
    for (const [first,second] of motion.swaps) {
        const vertical = second-first===n;
        const x = vertical ? .28 : 0, y = vertical ? 0 : .28;
        drawBetween(first,first,second,.5,-x,-y);
        drawBetween(second,second,first,.5,x,y);
    }
    for (const {topLeft,side,length,shift} of motion.rings) {
        const halfway = shift / 2, whole = Math.floor(halfway), part = halfway - whole;
        for (let i = 0; i < length; i++) {
            const source = polyrhythmRingIndex(n,topLeft,side,i);
            const from = polyrhythmRingIndex(n,topLeft,side,wrap(i+whole,length));
            const to = polyrhythmRingIndex(n,topLeft,side,wrap(i+whole+1,length));
            drawBetween(source,from,to,part);
        }
    }
}
