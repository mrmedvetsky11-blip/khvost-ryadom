/* Original schematic district. All geometry is local, including the illustrated markers. */
const Art = (() => {
  const road=(d,w=12,color='#fffef8')=>`<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
  function label(x,y,name,angle=0,size=16,color='#726f68',halo='#fffef8') {
    return `<text transform="translate(${x} ${y}) rotate(${angle})" fill="${color}" font-size="${size}" text-anchor="middle" font-weight="600" stroke="${halo}" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${name}</text>`;
  }
  function base() {
    let k=3373;
    function rand(){ k=(k*16807)%2147483647; return k/2147483647; }
    let out='<rect x="-2000" y="-1800" width="5000" height="4400" fill="#eeeae0"/>';
    // Neighbourhood blocks on a tilted grid.
    let blocks='';
    for(let i=-5;i<11;i++) for(let j=-5;j<12;j++) {
      const x=i*160,y=j*123;
      let block='';
      for(let a=0;a<3;a++) for(let b=0;b<2;b++){
        const w=26+rand()*12,h=22+rand()*16;
        block+=`<rect x="${16+44*a}" y="${15+47*b}" width="${w}" height="${h}" rx="4" fill="${rand()<.48?'#ddd8cf':'#e0dbd3'}" stroke="#d9d3c9" stroke-width="1.5"/>`;
      }
      blocks+=`<g transform="translate(${x} ${y})">${road('M0 123V0H160',i%3===0?19:11)}${block}</g>`;
    }
    out+='<g transform="translate(40 5) rotate(-16)">'+blocks+'</g>';
    const water='M930 -200 C785 10 873 135 830 270 C796 359 850 478 700 605 Q594 700 472 689 C310 680 95 840 -103 840';
    const park='M-90 136 L426 -35 L492 110 L764 32 L884 263 L765 540 L491 687 L204 747 L138 628 L205 562 L82 217Z';
    out+=road('M-400 282 L469 29 L1010 -128',33);
    out+=road('M-185 462L205 562L306 836',28);
    out+=`<path d="${park}" fill="#c4df93"/>`;
    out+=road('M-75 68 L160 834',22);
    out+=road('M43 -56L205 562L254 651L312 865',24);
    out+=road('M-32 658 L205 562',26);
    out+=road('M-23 140L426 -2 L487 125L800 35',22);
    out+=road('M-33 301L123 248L175 476L26 543',16);
    out+=road('M104 165L61 36',13);
    out+=road('M-85 404L117 346',13);
    out+=road(water,162,'#b8dfa9')+road(water,130,'#eef7df')+road(water,120,'#98d5e9')+road(water,109,'#96d5ee');
    for(let [x,y] of [[840,149],[817,306],[854,358],[795,484],[738,560],[627,655],[392,700],[223,736],[126,789],[868,40]]){
      out+=road(`M${x-11} ${y}q5 -5 11 0t11 0t11 0`,2.7,'#d6f3fb');
    }
    out+=road('M560 16L630 151L794 235L1060 334',27);
    out+=road('M794 235L1060 334',19,'#e3ded4');
    out+=road('M794 235L1060 334',13);
    out+=road('M139 584L237 766L284 922',26);
    out+=road('M222 738L246 780',18,'#d4cebf')+road('M222 738L246 780',12);
    out+=road('M130 306Q225 281 252 170T317 37 M146 166Q312 182 378 139T560 135L643 235L744 110 M205 562L416 495Q546 495 572 405T733 447 M254 651L416 495L363 288L252 170 M175 476Q241 427 228 344L130 306 M538 286Q488 352 416 386L306 412 M643 235L665 343Q626 392 646 550 M460 238L485 124 M525 610L495 500 M304 413L362 512 M175 476L89 201',9,'#fdf9e9');
    out+=road('M226 321 Q228 203 357 222 T510 165 M326 573 Q405 517 486 554T572 405 M576 301 Q541 372 472 394 T481 477 M283 472 Q259 510 294 546 M694 311 Q714 363 680 403',4,'#eaf5d7');
    out+=`<ellipse cx="509" cy="418" rx="97" ry="66" transform="rotate(-25 509 418)" fill="#b9d887"/>
      <circle cx="204" cy="562" r="51" fill="#faf7ed" stroke="#e5dfd0" stroke-width="5"/>
      <circle cx="363" cy="288" r="40" fill="#fdf9ec"/><circle cx="363" cy="288" r="27" fill="#9cd8e9" stroke="#d9d3c5" stroke-width="4"/>
      <g transform="translate(190 211) rotate(-17)"><rect width="71" height="39" rx="3" fill="#92cda8" stroke="#f7f9dd" stroke-width="3"/>
      <path d="M35 0V39M0 7H71M0 32H71M15 7V32M56 7V32M15 20H56" stroke="#f7f9dd" fill="none" stroke-width="1.6"/></g>
      <g transform="translate(617 159) rotate(12)"><rect width="58" height="34" rx="5" fill="#d1b991" stroke="#fffaf1" stroke-width="4"/><path d="M0 18H58" stroke="#ecd6b6" stroke-width="4"/></g>`;
    for(const route of Walk.paths) out+=road('M'+route.points.join(' L'),18,'#fff8e9');
    // Round canopies in small groves.
    for (const [cx,cy,spread,n] of [
      [104,145,50,12],[172,318,33,9],[222,378,42,10],[323,124,81,27],[381,63,53,14],[560,197,40,12],[700,139,41,12],[750,181,25,6],
      [257,554,24,6],[340,555,30,9],[415,423,42,9],[440,320,25,6],[531,530,45,9],[596,469,40,12],[692,358,35,9],[618,313,17,5],
      [44,466,25,7],[946,438,47,10],[820,647,42,12],[639,781,52,12],[50,689,55,14],[136,259,24,4],[112,588,15,3],[271,269,18,4]
    ]) {
      for(let a=0;a<n;a++){
        let x=Math.round(cx+(rand()*2-1)*spread),y=Math.round(cy+(rand()*2-1)*spread),r=Math.round(6+rand()*9);
        if(Walk.paths.some(p=>Walk.near(p,[x,y])))continue;
        const fill=['#93ce8e','#a7d78b','#87c98d','#b2db93'][Math.floor(rand()*4)];
        out+=`<circle cx="${x+2}" cy="${y+3}" r="${r}" fill="#599c73" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#79b97a" stroke-width="1"/><circle cx="${x-r/4}" cy="${y-r/4}" r="${r*.55}" fill="#d9ef9b" opacity=".3"/>`;
      }
    }
    const green=(x,y,s,r=0,f=16)=>label(x,y,s,r,f,'#345332','#d5eaaf');
    return out+green(506,355,'Липовый парк',-10,23)+green(284,305,'Фонтан')+green(469,493,'Лужайка')+
      green(636,154,'Кафе «Лист»',0,14)+green(644,474,'Спуск к реке',0,15)+green(492,552,'Набережная',-13,15)+
      label(90,289,'ул. Садовая',75,15)+label(309,47,'ул. Клёновая',-18,15)+
      label(75,623,'ул. Полевая',-22,14)+label(837,404,'р. Липовка',-72,18,'#357590','#bceaf6');
  }
  return {base};
})();


