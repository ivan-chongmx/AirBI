// Makes world-cup-teams.topojson, the map file for Power BI's Shape map visual.
// Source: Natural Earth 1:50m map units, public domain. See README.md in this folder.
import fs from 'fs';
import {topology} from 'topojson-server';
import {merge,feature,quantize} from 'topojson-client';
import {presimplify,simplify,filter,filterWeight} from 'topojson-simplify';
import {geoArea,geoCentroid} from 'd3-geo';

// Cut the far north and the piece of Russia past 180 degrees, so the map fills its rectangle.
const N=73,W=-169.5;
const commit='ca96624a56bd078437bca8184e78163e5039ad19';
const res=await fetch(`https://raw.githubusercontent.com/nvkelso/natural-earth-vector/${commit}/geojson/ne_50m_admin_0_map_units.geojson`);
if(!res.ok)throw Error('Download failed: '+res.status);
const src=await res.json();
const home={France:1,Netherlands:1,Norway:1,Portugal:1,'New Zealand':1};
const alias={'Cabo Verde':'Cape Verde','Democratic Republic of the Congo':'DR Congo',Ireland:'Republic of Ireland',Czechia:'Czech Republic','United States of America':'United States','Republic of Serbia':'Serbia','Türkiye':'Turkey','Côte d\'Ivoire':'Ivory Coast'};
const T=new Set(fs.readFileSync(new URL('../../data/Teams.csv',import.meta.url),'utf8').replace(/^\ufeff/,'').trim().split(/\r?\n/).slice(1).map(l=>l.split(',')[0]));
const name=p=>{if(T.has(p.GEOUNIT)&&!home[p.ADMIN])return p.GEOUNIT;const a=alias[p.ADMIN]||p.ADMIN;if(home[p.ADMIN]&&p.GEOUNIT!==p.ADMIN)return p.GEOUNIT;return a==='United Kingdom'?p.GEOUNIT:a};
const fs0=src.features.filter(f=>f.properties.ADMIN!=='Antarctica');
const topo=topology({a:{type:'FeatureCollection',features:fs0}});
const g={};topo.objects.a.geometries.forEach(x=>{(g[name(x.properties)]??=[]).push(x)});
const cut=(ring,inside,cross)=>{const o=[];for(let i=0;i<ring.length-1;i++){const a=ring[i],b=ring[i+1],A=inside(a),B=inside(b);if(A)o.push(a);if(A!==B)o.push(cross(a,b))}if(o.length)o.push(o[0]);return o};
const clip=r=>{r=cut(r,p=>p[1]<=N,(a,b)=>[a[0]+(b[0]-a[0])*(N-a[1])/(b[1]-a[1]),N]);return r.length>3?cut(r,p=>p[0]>=W,(a,b)=>[W,a[1]+(b[1]-a[1])*(W-a[0])/(b[0]-a[0])]):r};
const rad=Math.PI/180,disc=(x,y,r)=>[[...Array(25)].map((_,i)=>[x+r/Math.cos(y*rad)*Math.sin(i*15*rad),y+r*Math.cos(i*15*rad)])];
// Too small to see at this scale, so each gets a circle.
const small={'Cape Verde':[-23.8,15.8,1.7],'Curaçao':[-69,12.6,1.2],'Trinidad and Tobago':[-60.6,10.9,1.3],Jamaica:[-77.3,18.1,1.3],Qatar:[51.3,25.3,1.2],Kuwait:[47.6,29.4,1.2]};
// Countries that no longer exist get a square in the empty Pacific.
const former={Czechoslovakia:[-158,-20],'German DR':[-158,-32],Yugoslavia:[-158,-42.5]};
const feats=[];
for(const[id,gs]of Object.entries(g)){let c=merge(topo,gs).coordinates.map(p=>p.map(clip).filter(r=>r.length>3)).filter(p=>p.length);
 if(small[id])c=[disc(...small[id])];if(!c.length)continue;feats.push({type:'Feature',id,properties:{name:id},geometry:{type:'MultiPolygon',coordinates:c}})}
const my=l=>Math.log(Math.tan(Math.PI/4+l*rad/2))/rad,inv=m=>(2*Math.atan(Math.exp(m*rad))-Math.PI/2)/rad;
for(const[id,[x,y]]of Object.entries(former)){const s=3.4,t=inv(my(y)+s),b=inv(my(y)-s);feats.push({type:'Feature',id,properties:{name:id},geometry:{type:'MultiPolygon',coordinates:[[[[x-s,b],[x-s,t],[x+s,t],[x+s,b],[x-s,b]]]]}})}
let t=topology({teams:{type:'FeatureCollection',features:feats}});t=presimplify(t);t=simplify(t,0.045);t=filter(t,filterWeight(t,0.12));t=quantize(t,2e4);
// d3 fills the outside of a ring that winds the wrong way, so fix those.
const fc=feature(t,t.objects.teams);for(const f of fc.features)for(const p of f.geometry.coordinates)p.forEach((r,i)=>{const a=geoArea({type:'Polygon',coordinates:[r]});if((a>2*Math.PI)!==(i>0))r.reverse()});
fc.features=fc.features.filter(f=>f.geometry&&f.geometry.coordinates.length);
// Power BI centres a map on the average position of its land and cuts the world on the far side, which split Alaska.
// So draw the Mercator map at a tenth of its size around 0,0. No land is then near the cut.
const K=.1;for(const f of fc.features)f.geometry.coordinates=f.geometry.coordinates.map(p=>p.map(r=>r.map(([x,y])=>[x*K,inv(my(y)*K)])));
const out=quantize(topology({teams:fc}),2e4);
const chk=feature(out,out.objects.teams);
const out_=new URL('world-cup-teams.topojson',import.meta.url);
const ids=chk.features.map(f=>f.id);// Self-check: every team has exactly one shape, and no shape is inside out.
const miss=[...T].filter(x=>!ids.includes(x));if(miss.length||new Set(ids).size!==ids.length)throw Error('missing '+miss);
const bad=chk.features.filter(f=>geoArea(f)>2);if(bad.length)throw Error('winding '+bad.map(f=>f.id));
const mid=geoCentroid(chk)[0];if(out.bbox[0]<mid-90||out.bbox[2]>mid+90)throw Error('land near the cut');
fs.writeFileSync(out_,JSON.stringify(out));console.log(ids.length,fs.statSync(out_).size);
