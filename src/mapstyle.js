// v11.3: vector basemaps (MapLibre GL through the Leaflet bridge, tiles from OpenFreeMap, no key)
const OFM='https://tiles.openfreemap.org';
const OFMA='<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const HASGL=(()=>{try{if(!window.maplibregl||!L.maplibreGL)return false;const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}})();
// Original "arcade night" style for the D'oh! map: deep navy ground, quiet streets, neon accents on big roads.
function arcadeStyle(){
  const NM=['coalesce',['get','name:latin'],['get','name']];
  const cls=a=>['match',['get','class'],a,true,false];
  const W=(pairs)=>['interpolate',['exponential',1.5],['zoom'],...pairs];
  const road=(id,classes,color,widths,extra)=>Object.assign({id,type:'line',source:'omt','source-layer':'transportation',
    filter:['all',cls(classes),['!=',['get','brunnel'],'tunnel']],
    layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':color,'line-width':W(widths)}},extra||{});
  return {version:8,name:'Doh Arcade',
    glyphs:OFM+'/fonts/{fontstack}/{range}.pbf',
    sources:{omt:{type:'vector',url:OFM+'/planet',attribution:OFMA}},
    layers:[
      {id:'bg',type:'background',paint:{'background-color':'#0a0d1c'}},
      {id:'landuse-res',type:'fill',source:'omt','source-layer':'landuse',filter:cls(['residential','suburb','neighbourhood']),paint:{'fill-color':'#0e1229'}},
      {id:'landcover-green',type:'fill',source:'omt','source-layer':'landcover',filter:cls(['grass','wood','farmland','wetland']),paint:{'fill-color':'#0c1f1b','fill-opacity':.85}},
      {id:'park',type:'fill',source:'omt','source-layer':'park',paint:{'fill-color':'#0e2620','fill-outline-color':'#14382c'}},
      {id:'landcover-sand',type:'fill',source:'omt','source-layer':'landcover',filter:cls(['sand','ice']),paint:{'fill-color':'#16182c'}},
      {id:'water',type:'fill',source:'omt','source-layer':'water',paint:{'fill-color':'#0b1a40'}},
      {id:'waterway',type:'line',source:'omt','source-layer':'waterway',paint:{'line-color':'#123070','line-width':W([8,.5,16,4])}},
      {id:'aeroway',type:'line',source:'omt','source-layer':'aeroway',minzoom:11,paint:{'line-color':'#1c2450','line-width':W([11,1,17,20])}},
      {id:'building',type:'fill',source:'omt','source-layer':'building',minzoom:14,paint:{'fill-color':'#141a38','fill-outline-color':'#1f2858','fill-opacity':['interpolate',['linear'],['zoom'],14,0,15,.9]}},
      {id:'boundary-country',type:'line',source:'omt','source-layer':'boundary',filter:['all',['==',['get','admin_level'],2],['!=',['get','maritime'],1]],paint:{'line-color':'#7a4fd0','line-width':W([2,.6,10,2]),'line-dasharray':[3,2]}},
      road('tunnel',['motorway','trunk','primary','secondary','tertiary','minor','service'],'#1a2148',[10,.5,18,10],{filter:['==',['get','brunnel'],'tunnel'],paint:{'line-color':'#1a2148','line-width':W([10,.5,18,10]),'line-dasharray':[2,1]}}),
      road('path',['path','track'],'#2b3468',[14,.6,18,2],{minzoom:14,paint:{'line-color':'#2b3468','line-width':W([14,.6,18,2]),'line-dasharray':[2,1.5]}}),
      road('minor',['minor','service'],'#1d2652',[12,.4,14,1.6,18,12],{minzoom:12}),
      road('secondary',['secondary','tertiary'],'#2b3a78',[9,.5,14,3,18,16]),
      road('primary',['primary','trunk'],'#3f4ea0',[7,.6,14,4,18,20]),
      road('motorway-glow',['motorway'],'#8a3fd6',[5,1.5,14,9,18,30],{paint:{'line-color':'#8a3fd6','line-width':W([5,1.5,14,9,18,30]),'line-opacity':.25,'line-blur':3}}),
      road('motorway',['motorway'],'#9b5cff',[5,.6,14,3.5,18,16]),
      {id:'rail',type:'line',source:'omt','source-layer':'transportation',minzoom:11,filter:cls(['rail','transit']),paint:{'line-color':'#1f8aa6','line-opacity':.55,'line-width':W([11,.6,18,2.5]),'line-dasharray':[3,3]}},
      {id:'water-name',type:'symbol',source:'omt','source-layer':'water_name',filter:['==',['geometry-type'],'Point'],layout:{'text-field':NM,'text-font':['Noto Sans Italic'],'text-size':12},paint:{'text-color':'#4c7fe0','text-halo-color':'#0a0d1c','text-halo-width':1.5}},
      {id:'water-name-line',type:'symbol',source:'omt','source-layer':'water_name',filter:['==',['geometry-type'],'LineString'],layout:{'text-field':NM,'text-font':['Noto Sans Italic'],'text-size':12,'symbol-placement':'line'},paint:{'text-color':'#4c7fe0','text-halo-color':'#0a0d1c','text-halo-width':1.5}},
      {id:'road-name',type:'symbol',source:'omt','source-layer':'transportation_name',minzoom:14,layout:{'text-field':NM,'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],14,10,18,13],'symbol-placement':'line','text-letter-spacing':.04},paint:{'text-color':'#9aa5e0','text-halo-color':'#0a0d1c','text-halo-width':1.6}},
      {id:'place-small',type:'symbol',source:'omt','source-layer':'place',minzoom:12,filter:cls(['suburb','quarter','neighbourhood']),layout:{'text-field':NM,'text-font':['Noto Sans Bold'],'text-size':11,'text-transform':'uppercase','text-letter-spacing':.18,'text-max-width':8},paint:{'text-color':'#6f7bc0','text-halo-color':'#0a0d1c','text-halo-width':1.5}},
      {id:'place-town',type:'symbol',source:'omt','source-layer':'place',minzoom:6,filter:cls(['town','village']),layout:{'text-field':NM,'text-font':['Noto Sans Bold'],'text-size':['interpolate',['linear'],['zoom'],6,10,14,15]},paint:{'text-color':'#c9d0ff','text-halo-color':'#0a0d1c','text-halo-width':1.8}},
      {id:'place-city',type:'symbol',source:'omt','source-layer':'place',filter:cls(['city']),layout:{'text-field':NM,'text-font':['Noto Sans Bold'],'text-size':['interpolate',['linear'],['zoom'],4,11,12,20],'text-letter-spacing':.06},paint:{'text-color':'#ffd90f','text-halo-color':'#0a0d1c','text-halo-width':2}},
      {id:'place-country',type:'symbol',source:'omt','source-layer':'place',maxzoom:7,filter:cls(['country']),layout:{'text-field':NM,'text-font':['Noto Sans Bold'],'text-size':['interpolate',['linear'],['zoom'],2,10,6,15],'text-transform':'uppercase','text-letter-spacing':.2},paint:{'text-color':'#45e6ff','text-halo-color':'#0a0d1c','text-halo-width':1.8}}
    ]};
}
