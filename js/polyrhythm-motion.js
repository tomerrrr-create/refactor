import { polyrhythmRingIndex } from './simulations/polyrhythm.js';

const wrap = (offset,length) => ((offset % length) + length) % length;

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
    ctx.fillStyle = '#000000';
    ctx.fillRect(0,0,width,height);

    // Stationary areas include protected cells and any block that skipped the beat.
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n;) {
            const i = y*n+x;
            if (motion.moving[i]) { x++; continue; }
            const tile = board[i];
            const shade = tile.isGold ? gold : color(tile.k);
            let end = x+1;
            if (!gap) {
                while (end < n && !motion.moving[y*n+end]) {
                    const next = board[y*n+end];
                    if ((next.isGold ? gold : color(next.k)) !== shade) break;
                    end++;
                }
            }
            ctx.fillStyle = shade;
            ctx.fillRect(x*pitch,y*pitch,(end-x)*cell,cell);
            x = end;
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
