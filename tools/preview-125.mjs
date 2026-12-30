import {cityArt} from './patch-120-art.mjs';
import {renderDetail,vesselCubes,paintedTexture,textureSpec} from './detail-art.mjs';
import {serviceCubes,serviceTexture} from './service-art.mjs';
import {canvas,png} from './art.mjs';
import {writeFileSync} from 'node:fs';
const sheet=canvas(1200,960,[225,226,218,255]);
const keys=['phone_x_gray','phone_x_silver','phone_18_blue','phone_18_orange','phone_18_blue','ar15','hk416','mp5','xm1014','baton','wash_rack','kitchen_rack','service_bell','glass','wine_glass'];
for(const [i,k] of keys.entries()){
 const {cubes,atlas}=i<12?cityArt(k,1,i===4):i===12?{cubes:serviceCubes(k),atlas:serviceTexture(k)}:{cubes:vesselCubes(k),atlas:paintedTexture(textureSpec(k,'ware',['#b6dfde','#b6dfde','#e0efec']))};
 const im=renderDetail(cubes,{ware:atlas},224,288,{front:i<5||i>9,printedCover:true,alphaBlend:true});
 for(let j=0;j<224*288;j++)if(im.data[4*j+3])sheet.data.set(im.data.slice(j*4,j*4+4),4*(i%5*240+j%224+8+1200*(16+Math.floor(j/224)+320*Math.floor(i/5))));
}
writeFileSync('previews/edition-125.png',png(1200,960,sheet.data));
