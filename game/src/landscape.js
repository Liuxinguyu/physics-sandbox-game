import { FIELD, GRID, SKY_LINE, TOWER_LINE, makeRandom } from './config.js';

export function polygon(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fill();
}

export function stroke(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

export function disk(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function createLandscape(seed) {
  const random = makeRandom(seed ^ 7182);
  const stars = Array.from({ length: 155 }, () => [180 + random() * 1090, 91 + random() * 330, 0.5 + random() * 1.2]);
  const grit = Array.from({ length: 230 }, () => [178 + random() * 1082, 622 + random() * 60, 2 + random() * 14]);
  const cliffs = [
    [[178, 618], [827, 618], [837, 646], [861, 665], [870, 700], [178, 700]],
    [[1069, 618], [1260, 618], [1260, 700], [1021, 700], [1042, 668], [1048, 646]],
  ];
  const hills = [
    [[178, 436], [251, 391], [298, 423], [390, 355], [462, 414], [527, 391], [626, 445], [697, 356], [769, 319], [854, 395], [906, 357], [1029, 427], [1135, 346], [1260, 430]],
    [[178, 521], [279, 437], [350, 466], [440, 411], [534, 492], [565, 475], [623, 514], [747, 427], [832, 471], [905, 437], [1021, 526], [1129, 416], [1260, 478]],
    [[178, 556], [275, 510], [348, 548], [463, 513], [557, 568], [653, 515], [737, 553], [812, 525], [934, 576], [1039, 518], [1160, 551], [1260, 520]],
  ];

  function clouds(ctx, time) {
    const formations = [[255, 243, 0.75], [649, 225, 1.12], [1114, 151, 0.66], [927, 301, 0.54], [392, 318, 0.39]];
    formations.forEach(([start, y, scale], i) => {
      const x = 190 + ((start - 190 + time * (3 + i) + 1090) % 1090);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#b9cfd8';
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.moveTo(-92, 11);
      ctx.bezierCurveTo(-80, 1, -63, 2, -53, 1);
      ctx.bezierCurveTo(-47, -24, -17, -24, -5, -10);
      ctx.bezierCurveTo(16, -36, 55, -24, 59, -3);
      ctx.bezierCurveTo(81, -2, 92, 2, 104, 11);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.09;
      ctx.fillRect(-105, 16, 172, 3);
      ctx.fillRect(-62, 24, 99, 2);
      ctx.restore();
    });
  }

  return function drawLandscape(ctx, world) {
    const gradient = ctx.createLinearGradient(0, 91, 0, 620);
    gradient.addColorStop(0, '#111b35');
    gradient.addColorStop(0.48, '#233450');
    gradient.addColorStop(1, '#a47778');
    ctx.fillStyle = gradient;
    ctx.fillRect(178, 92, 1082, 604);

    for (const [x, y, radius] of stars) {
      ctx.globalAlpha = radius / 3.6;
      disk(ctx, x, y, radius, '#d4e7fd');
    }
    ctx.globalAlpha = 1;
    const sx = 1006;
    const sy = 236;
    const glow = ctx.createRadialGradient(sx, sy, 12, sx, sy, 176);
    glow.addColorStop(0, '#ffb77870');
    glow.addColorStop(1, '#ffb77800');
    disk(ctx, sx, sy, 176, glow);
    disk(ctx, sx, sy, 49, '#ffd397');
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, 49, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#ee9b7675';
      ctx.fillRect(sx - 51, sy + 12 + i * 7, 103, 2 + i);
    }
    ctx.restore();
    clouds(ctx, world.time);

    hills.forEach((ridge, i) => polygon(ctx, [...ridge, [1260, 695], [178, 695]], ['#4f536d', '#3a435d', '#273650'][i]));
    stroke(ctx, [[180, 575], [346, 591], [476, 567], [655, 590], [750, 575], [983, 617], [1159, 574], [1260, 581]], '#adc2db22', 2);
    polygon(ctx, [[795, 618], [1105, 618], [1058, 696], [854, 696]], '#111c30');
    polygon(ctx, [[835, 636], [1049, 647], [1021, 695], [868, 695]], '#182740');
    for (const cliff of cliffs) {
      ctx.save();
      polygon(ctx, cliff, '#222937');
      ctx.clip();
      for (let y = 632; y < 696; y += 11) {
        stroke(ctx, [[178, y], [399, y - 2], [629, y + 4], [839, y], [1090, y + 2], [1260, y - 2]], '#59445479', 3);
      }
      for (const [x, y, len] of grit) stroke(ctx, [[x, y], [x + len, y]], '#9b7a771f', 1);
      ctx.restore();
    }
    stroke(ctx, [[178, 618], [827, 618], [837, 646], [861, 665], [870, 696]], '#db9977', 3);
    stroke(ctx, [[1021, 696], [1042, 668], [1048, 646], [1069, 618], [1260, 618]], '#db9977', 3);
    stroke(ctx, [[178, 623], [826, 623]], '#f3b18652', 3);
    stroke(ctx, [[1070, 623], [1260, 623]], '#f3b18652', 3);
    for (const x of [819, 1079]) {
      stroke(ctx, [[x, 616], [x, 594]], '#f5ce91', 2);
      polygon(ctx, [[x, 594], [x + 15, 599], [x, 604]], '#fd9770');
    }

    if (world.mode === 'build' && world.screen === 'game') {
      ctx.fillStyle = '#e7f7ff29';
      for (let x = 190; x < 1260; x += GRID) for (let y = 99; y < 618; y += GRID) ctx.fillRect(x, y, 1.4, 1.4);
    }
    ctx.setLineDash([5, 9]);
    stroke(ctx, [[178, SKY_LINE], [1260, SKY_LINE]], '#cab5ff64');
    stroke(ctx, [[178, TOWER_LINE], [1260, TOWER_LINE]], '#ff897a9c');
    ctx.setLineDash([]);
  };
}
