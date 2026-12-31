// Carros: 4 atributos (1-10) que somam sempre 28. O ajuste fino que garante
// tempos iguais fica em balance.js (gerado por tools/balance.mjs).
export const CARS = [
  { id: 'porsche', brand: 'Porsche', name: '911 GT3 RS', year: '2024', vel: 6, ace: 7, cur: 10, nit: 5,
    colors: ['#e9ecee', '#3f9b46', '#2f6fd0', '#f0c419'], cyl: 6, note: 1.12, tip: 'Cola no chão: freie menos nas curvas.' },
  { id: 'ferrari', brand: 'Ferrari', name: 'LaFerrari', year: 'Edição do jogo', vel: 9, ace: 8, cur: 7, nit: 4,
    colors: ['#d3121b', '#f3c613', '#1b1c20', '#eceeef'], cyl: 12, note: 1.2, tip: 'Voa nas retas, mas o nitro é curto.' },
  { id: 'lambo', brand: 'Lamborghini', name: 'Aventador', year: 'Edição do jogo', vel: 8, ace: 7, cur: 7, nit: 6,
    colors: ['#f2a20c', '#8fc31f', '#eceeef', '#5b2a86'], cyl: 12, note: 1.08, tip: 'Equilibrado: bom em qualquer pista.' },
  { id: 'bmw', brand: 'BMW', name: 'M4 CS', year: '2025', vel: 5, ace: 7, cur: 8, nit: 8,
    colors: ['#3f7f9c', '#e8eaea', '#1f7a4d', '#2a2c31'], cyl: 6, note: 0.96, tip: 'Final menor, nitro forte e rápido.' },
  { id: 'demon', brand: 'Dodge', name: 'Challenger Demon', year: 'Edição do jogo', vel: 7, ace: 10, cur: 3, nit: 8,
    colors: ['#6a2fa0', '#c9151e', '#26282c', '#ee7a12'], cyl: 8, note: 0.72, tip: 'Arranca como foguete. Freie antes da curva.' },
  { id: 'corvette', brand: 'Chevrolet', name: 'Corvette ZR1', year: '2025', vel: 10, ace: 7, cur: 6, nit: 5,
    colors: ['#1f62c9', '#f0bd16', '#d8dadd', '#c62a18'], cyl: 8, note: 0.84, tip: 'A maior velocidade final do jogo.' },
];
export const carById = id => CARS.find(c => c.id === id) || CARS[0];

export const DIFFS = {
  facil:   { name: 'Fácil',   vmax: .905, corner: .78, nitro: .45, react: .42, perfect: .30, miss: .30 },
  normal:  { name: 'Normal',  vmax: .955, corner: .88, nitro: .75, react: .28, perfect: .60, miss: .12 },
  dificil: { name: 'Difícil', vmax: 1.0,  corner: .97, nitro: 1.0, react: .17, perfect: .88, miss: .03 },
};

// Segmentos: [comprimento m, raio m (+direita, -esquerda, 0 reta), altura final m]
export const MAPS = [
  { id: 'sp', name: 'São Paulo', sub: 'Paulista, túnel, Marginal e Ponte Estaiada', night: false,
    segs: [[620,0,0],[190,240,0],[260,0,3],[210,-170,3],[170,150,2],[380,0,0],[200,-120,-3],[320,0,-6],[230,190,-6],[190,-260,-2],
      [420,0,0],[170,105,0],[210,-130,0],[360,0,1],[260,-300,2],[220,220,7],[520,0,12],[240,-210,8],[180,130,3],[300,0,0],[190,-115,0],[430,0,0],[250,0,0]],
    zones: [['paulista',1450],['tunel',2050],['centro',3550],['marginal',4350],['ponte',5080],['paulista',99999]] },
  { id: 'tk', name: 'Tóquio', sub: 'Shibuya, via expressa, baía e parque', night: true,
    segs: [[520,0,0],[180,-140,0],[150,125,0],[300,0,0],[200,-105,0],[240,0,2],[260,230,9],[420,0,12],[300,-260,12],[260,250,12],
      [560,0,14],[260,-190,11],[200,150,6],[260,0,2],[210,110,0],[200,-120,0],[330,0,2],[220,170,5],[240,-150,3],[280,0,0],[180,-110,0],[400,0,0],[250,0,0]],
    zones: [['shibuya',1590],['expressa',2700],['baia',3330],['expressa',3750],['parque',5000],['shibuya',99999]] },
  { id: 'it', name: 'Itália', sub: 'Toscana, vila medieval, costa e Roma', night: false,
    segs: [[480,0,2],[240,260,8],[200,-150,12],[260,0,8],[230,140,3],[220,-180,6],[360,0,10],[170,-105,10],[180,115,9],[260,0,8],
      [260,-160,12],[240,150,15],[220,-120,14],[300,0,10],[230,140,7],[260,-230,5],[420,0,2],[200,120,0],[190,-120,0],[340,0,0],[220,-200,0],[460,0,0],[250,0,0]],
    zones: [['toscana',2020],['vila',2790],['costa',4270],['toscana',4560],['roma',99999]] },
];
export const mapById = id => MAPS.find(m => m.id === id) || MAPS[0];
export const TAIL = 250;               // pista extra depois da chegada
export const DRAG_DIST = [402, 804];
