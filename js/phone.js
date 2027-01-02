// What a phone's graphics chip does not have to do. On a phone almost all of the cost is the work for each pixel, so that is what is cut.
import * as THREE from '../vendor/three.module.min.js';
export const PHONE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/.test(navigator.userAgent);
export const grain = n => PHONE ? Math.min(3, n) : n; // how often a slanted texture is read
export const SHADOW = PHONE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
if (PHONE) { // soft shadow edges from 4 reads in place of 17
  const S = THREE.ShaderChunk.shadowmap_pars_fragment, a = S.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = S.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (a > 0 && b > a) THREE.ShaderChunk.shadowmap_pars_fragment = `${S.slice(0, a)}#if defined( SHADOWMAP_TYPE_PCF )
    vec2 px = 1.25 / shadowMapSize, uv = shadowCoord.xy / px - .5, f = fract( uv ), q = ( floor( uv ) + .5 ) * px; f = f * f * ( 3. - 2. * f );
    shadow = mix( mix( texture2DCompare( shadowMap, q, shadowCoord.z ), texture2DCompare( shadowMap, q + vec2( px.x, 0. ), shadowCoord.z ), f.x ), mix( texture2DCompare( shadowMap, q + vec2( 0., px.y ), shadowCoord.z ), texture2DCompare( shadowMap, q + px, shadowCoord.z ), f.x ), f.y );
    ${S.slice(b)}`;
}
