export const THEMES={
  'pastel-playroom':{
    background:'#e5f3f5',wallLeft:'#fff1df',wallRight:'#ffe5dc',wallTrim:'#d4977d',
    wallStripe:'#f8c8ba',floorLight:'#f7dfbb',floorDark:'#efd2ac',floorLine:'#c89673',
    floorEdge:'#c78662',shadow:'rgba(96,64,49,.20)',valid:'rgba(88,189,121,.46)',
    validLine:'#2c9a61',invalid:'rgba(232,85,98,.48)',invalidLine:'#cf4056',
  },
  'simple-white':{
    background:'#e9f1f4',wallLeft:'#fffdf7',wallRight:'#f7f5ef',wallTrim:'#d7cbc0',
    wallStripe:'#f0ece5',floorLight:'#faf9f5',floorDark:'#f2efe9',floorLine:'#ddd6cd',
    floorEdge:'#d0c8bd',shadow:'rgba(70,65,60,.16)',valid:'rgba(88,189,121,.46)',
    validLine:'#2c9a61',invalid:'rgba(232,85,98,.48)',invalidLine:'#cf4056',
  },
};

export function getTheme(id) { return THEMES[id]||THEMES['pastel-playroom']; }
