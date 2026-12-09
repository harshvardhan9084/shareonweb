(()=>{var{defineProperty:o7,getOwnPropertyNames:fZ,getOwnPropertyDescriptor:hZ}=Object,bZ=Object.prototype.hasOwnProperty;function xZ(J){return this[J]}var gZ=(J)=>{var Q=(X$??=new WeakMap).get(J),$;if(Q)return Q;if(Q=o7({},"__esModule",{value:!0}),J&&typeof J==="object"||typeof J==="function"){for(var W of fZ(J))if(!bZ.call(Q,W))o7(Q,W,{get:xZ.bind(J,W),enumerable:!($=hZ(J,W))||$.enumerable})}return X$.set(J,Q),Q},X$;var pZ=(J)=>J;function mZ(J,Q){this[J]=pZ.bind(null,Q)}var lZ=(J,Q)=>{for(var $ in Q)o7(J,$,{get:Q[$],enumerable:!0,configurable:!0,set:mZ.bind(Q,$)})};var EG={};lZ(EG,{mountHeroNet:()=>wZ});var h$="187";var b$=0,k6=1,x$=2;var _8=1,g$=2,G8=3,N8=0,jJ=1,tJ=2,b9=0,P8=1,L6=2,V6=3,B6=4,p$=5;var E8=100,m$=101,l$=102,d$=103,u$=104,c$=200,n$=201,s$=202,i$=203,o$=204,a$=205,r$=206,t$=207,e$=208,JW=209,QW=210,$W=211,WW=212,ZW=213,KW=214,HW=0,YW=1,XW=2,z6=3,UW=4,GW=5,NW=6,EW=7,qW=0,FW=1,DW=2,eJ=0,I6=1,A6=2,_6=3,P6=4,C6=5,w6=6,T6=7;var C8=301,q8=302,M7=303,k7=304,OW=1000,L7=1001,RW=1002,I9=1003,MW=1004;var w8=1005;var pJ=1006,V7=1007;var A9=1008;var oJ=1009,kW=1010,LW=1011,T8=1012,S6=1013,_9=1014,N9=1015,J9=1016,j6=1017,y6=1018,x9=1020,VW=35902,BW=35899,zW=1021,IW=1022,E9=1023,F8=1026,P9=1027,AW=1028,v6=1029,g9=1030,f6=1031;var h6=1033,B7=33776,z7=33777,I7=33778,A7=33779,b6=35840,x6=35841,g6=35842,p6=35843,m6=36196,l6=37492,d6=37496,u6=37488,c6=37489,_7=37490,n6=37491,s6=37808,i6=37809,o6=37810,a6=37811,r6=37812,t6=37813,e6=37814,JQ=37815,QQ=37816,$Q=37817,WQ=37818,ZQ=37819,KQ=37820,HQ=37821,YQ=36492,XQ=36494,UQ=36495,GQ=36283,NQ=36284,P7=36285,EQ=36286;var qQ=0,_W=1,p9="",PW="srgb",FQ="srgb-linear",DQ="linear",QJ="srgb";var CW=512,wW=513,TW=514,OQ=515,SW=516,jW=517,RQ=518,MQ=519;var kQ="300 es",LQ=2000;function dZ(J){for(let Q=J.length-1;Q>=0;--Q)if(J[Q]>=65535)return!0;return!1}function uZ(J){return ArrayBuffer.isView(J)&&!(J instanceof DataView)}function A8(J){return document.createElementNS("http://www.w3.org/1999/xhtml",J)}function yW(){let J=A8("canvas");return J.style.display="block",J}var U$={},X8=null;function VQ(...J){let Q="THREE."+J.shift();if(X8)X8("log",Q,...J);else console.log(Q,...J)}function vW(J){let Q=J[0];if(typeof Q==="string"&&Q.startsWith("TSL:")){let $=J[1];if($&&$.isStackTrace)J[0]+=" "+$.getLocation();else J[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return J}function S0(...J){J=vW(J);let Q="THREE."+J.shift();if(X8)X8("warn",Q,...J);else{let $=J[0];if($&&$.isStackTrace)console.warn($.getError(Q));else console.warn(Q,...J)}}function v0(...J){J=vW(J);let Q="THREE."+J.shift();if(X8)X8("error",Q,...J);else{let $=J[0];if($&&$.isStackTrace)console.error($.getError(Q));else console.error(Q,...J)}}function I8(...J){let Q=J.join(" ");if(Q in U$)return;U$[Q]=!0,S0(...J)}function fW(J,Q,$){return new Promise(function(W,Z){function K(){switch(J.clientWaitSync(Q,J.SYNC_FLUSH_COMMANDS_BIT,0)){case J.WAIT_FAILED:Z();break;case J.TIMEOUT_EXPIRED:setTimeout(K,$);break;default:W()}}setTimeout(K,$)})}var hW={[0]:0,[2]:6,[4]:4,[3]:5,[1]:1,[6]:2,[7]:7,[5]:3};class q9{addEventListener(J,Q){if(this._listeners===void 0)this._listeners={};let $=this._listeners;if($[J]===void 0)$[J]=[];if($[J].indexOf(Q)===-1)$[J].push(Q)}hasEventListener(J,Q){let $=this._listeners;if($===void 0)return!1;return $[J]!==void 0&&$[J].indexOf(Q)!==-1}removeEventListener(J,Q){let $=this._listeners;if($===void 0)return;let W=$[J];if(W!==void 0){let Z=W.indexOf(Q);if(Z!==-1)W.splice(Z,1)}}dispatchEvent(J){let Q=this._listeners;if(Q===void 0)return;let $=Q[J.type];if($!==void 0){J.target=this;let W=$.slice(0);for(let Z=0,K=W.length;Z<K;Z++)W[Z].call(this,J);J.target=null}}}var IJ=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var a7=Math.PI/180,D7=180/Math.PI;function S8(){let J=Math.random()*4294967295|0,Q=Math.random()*4294967295|0,$=Math.random()*4294967295|0,W=Math.random()*4294967295|0;return(IJ[J&255]+IJ[J>>8&255]+IJ[J>>16&255]+IJ[J>>24&255]+"-"+IJ[Q&255]+IJ[Q>>8&255]+"-"+IJ[Q>>16&15|64]+IJ[Q>>24&255]+"-"+IJ[$&63|128]+IJ[$>>8&255]+"-"+IJ[$>>16&255]+IJ[$>>24&255]+IJ[W&255]+IJ[W>>8&255]+IJ[W>>16&255]+IJ[W>>24&255]).toLowerCase()}function c0(J,Q,$){return Math.max(Q,Math.min($,J))}function cZ(J,Q){return(J%Q+Q)%Q}function r7(J,Q,$){return(1-$)*J+$*Q}function bW(J){return Math.pow(2,Math.floor(Math.log(J)/Math.LN2))}function BQ(J){switch(J.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function nZ(J,Q){if(Q.constructor===Float32Array)return J;let $=BQ(Q);if($===void 0)throw Error("THREE.MathUtils: Invalid component type.");return Math.max(J/$,-1)}function sZ(J,Q){if(Q.constructor===Float32Array)return J;let $=BQ(Q);if($===void 0)throw Error("THREE.MathUtils: Invalid component type.");return Math.round(J*$)}class a0{static{this.prototype.isVector2=!0}constructor(J=0,Q=0){this.x=J,this.y=Q}get width(){return this.x}set width(J){this.x=J}get height(){return this.y}set height(J){this.y=J}set(J,Q){return this.x=J,this.y=Q,this}setScalar(J){return this.x=J,this.y=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;default:throw Error("THREE.Vector2: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;default:throw Error("THREE.Vector2: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y)}copy(J){return this.x=J.x,this.y=J.y,this}add(J){return this.x+=J.x,this.y+=J.y,this}addScalar(J){return this.x+=J,this.y+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this}subScalar(J){return this.x-=J,this.y-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this}multiply(J){return this.x*=J.x,this.y*=J.y,this}multiplyScalar(J){return this.x*=J,this.y*=J,this}divide(J){return this.x/=J.x,this.y/=J.y,this}divideScalar(J){return this.multiplyScalar(1/J)}applyMatrix3(J){let Q=this.x,$=this.y,W=J.elements;return this.x=W[0]*Q+W[3]*$+W[6],this.y=W[1]*Q+W[4]*$+W[7],this}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this}clamp(J,Q){return this.x=c0(this.x,J.x,Q.x),this.y=c0(this.y,J.y,Q.y),this}clampScalar(J,Q){return this.x=c0(this.x,J,Q),this.y=c0(this.y,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(c0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(J){return this.x*J.x+this.y*J.y}cross(J){return this.x*J.y-this.y*J.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(J){let Q=Math.sqrt(this.lengthSq()*J.lengthSq());if(Q===0)return Math.PI/2;let $=this.dot(J)/Q;return Math.acos(c0($,-1,1))}distanceTo(J){return Math.sqrt(this.distanceToSquared(J))}distanceToSquared(J){let Q=this.x-J.x,$=this.y-J.y;return Q*Q+$*$}manhattanDistanceTo(J){return Math.abs(this.x-J.x)+Math.abs(this.y-J.y)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this}equals(J){return J.x===this.x&&J.y===this.y}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this}rotateAround(J,Q){let $=Math.cos(Q),W=Math.sin(Q),Z=this.x-J.x,K=this.y-J.y;return this.x=Z*$-K*W+J.x,this.y=Z*W+K*$+J.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class F9{constructor(J=0,Q=0,$=0,W=1){this.isQuaternion=!0,this._x=J,this._y=Q,this._z=$,this._w=W}static slerpFlat(J,Q,$,W,Z,K,H){let Y=$[W+0],X=$[W+1],U=$[W+2],F=$[W+3],E=Z[K+0],G=Z[K+1],q=Z[K+2],k=Z[K+3];if(F!==k||Y!==E||X!==G||U!==q){let z=Y*E+X*G+U*q+F*k;if(z<0)E=-E,G=-G,q=-q,k=-k,z=-z;let N=1-H;if(z<0.9995){let D=Math.acos(z),I=Math.sin(D);N=Math.sin(N*D)/I,H=Math.sin(H*D)/I,Y=Y*N+E*H,X=X*N+G*H,U=U*N+q*H,F=F*N+k*H}else{Y=Y*N+E*H,X=X*N+G*H,U=U*N+q*H,F=F*N+k*H;let D=1/Math.sqrt(Y*Y+X*X+U*U+F*F);Y*=D,X*=D,U*=D,F*=D}}J[Q]=Y,J[Q+1]=X,J[Q+2]=U,J[Q+3]=F}static multiplyQuaternionsFlat(J,Q,$,W,Z,K){let H=$[W],Y=$[W+1],X=$[W+2],U=$[W+3],F=Z[K],E=Z[K+1],G=Z[K+2],q=Z[K+3];return J[Q]=H*q+U*F+Y*G-X*E,J[Q+1]=Y*q+U*E+X*F-H*G,J[Q+2]=X*q+U*G+H*E-Y*F,J[Q+3]=U*q-H*F-Y*E-X*G,J}get x(){return this._x}set x(J){this._x=J,this._onChangeCallback()}get y(){return this._y}set y(J){this._y=J,this._onChangeCallback()}get z(){return this._z}set z(J){this._z=J,this._onChangeCallback()}get w(){return this._w}set w(J){this._w=J,this._onChangeCallback()}set(J,Q,$,W){return this._x=J,this._y=Q,this._z=$,this._w=W,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(J){return this._x=J.x,this._y=J.y,this._z=J.z,this._w=J.w,this._onChangeCallback(),this}setFromEuler(J,Q=!0){let{_x:$,_y:W,_z:Z,_order:K}=J,H=Math.cos,Y=Math.sin,X=H($/2),U=H(W/2),F=H(Z/2),E=Y($/2),G=Y(W/2),q=Y(Z/2);switch(K){case"XYZ":this._x=E*U*F+X*G*q,this._y=X*G*F-E*U*q,this._z=X*U*q+E*G*F,this._w=X*U*F-E*G*q;break;case"YXZ":this._x=E*U*F+X*G*q,this._y=X*G*F-E*U*q,this._z=X*U*q-E*G*F,this._w=X*U*F+E*G*q;break;case"ZXY":this._x=E*U*F-X*G*q,this._y=X*G*F+E*U*q,this._z=X*U*q+E*G*F,this._w=X*U*F-E*G*q;break;case"ZYX":this._x=E*U*F-X*G*q,this._y=X*G*F+E*U*q,this._z=X*U*q-E*G*F,this._w=X*U*F+E*G*q;break;case"YZX":this._x=E*U*F+X*G*q,this._y=X*G*F+E*U*q,this._z=X*U*q-E*G*F,this._w=X*U*F-E*G*q;break;case"XZY":this._x=E*U*F-X*G*q,this._y=X*G*F-E*U*q,this._z=X*U*q+E*G*F,this._w=X*U*F+E*G*q;break;default:S0("Quaternion: .setFromEuler() encountered an unknown order: "+K)}if(Q===!0)this._onChangeCallback();return this}setFromAxisAngle(J,Q){let $=Q/2,W=Math.sin($);return this._x=J.x*W,this._y=J.y*W,this._z=J.z*W,this._w=Math.cos($),this._onChangeCallback(),this}setFromRotationMatrix(J){let Q=J.elements,$=Q[0],W=Q[4],Z=Q[8],K=Q[1],H=Q[5],Y=Q[9],X=Q[2],U=Q[6],F=Q[10],E=$+H+F;if(E>0){let G=0.5/Math.sqrt(E+1);this._w=0.25/G,this._x=(U-Y)*G,this._y=(Z-X)*G,this._z=(K-W)*G}else if($>H&&$>F){let G=2*Math.sqrt(1+$-H-F);this._w=(U-Y)/G,this._x=0.25*G,this._y=(W+K)/G,this._z=(Z+X)/G}else if(H>F){let G=2*Math.sqrt(1+H-$-F);this._w=(Z-X)/G,this._x=(W+K)/G,this._y=0.25*G,this._z=(Y+U)/G}else{let G=2*Math.sqrt(1+F-$-H);this._w=(K-W)/G,this._x=(Z+X)/G,this._y=(Y+U)/G,this._z=0.25*G}return this._onChangeCallback(),this}setFromUnitVectors(J,Q){let $=J.dot(Q)+1;if($<0.00000001)if($=0,Math.abs(J.x)>Math.abs(J.z))this._x=-J.y,this._y=J.x,this._z=0,this._w=$;else this._x=0,this._y=-J.z,this._z=J.y,this._w=$;else this._x=J.y*Q.z-J.z*Q.y,this._y=J.z*Q.x-J.x*Q.z,this._z=J.x*Q.y-J.y*Q.x,this._w=$;return this.normalize()}angleTo(J){return 2*Math.acos(Math.abs(c0(this.dot(J),-1,1)))}rotateTowards(J,Q){let $=this.angleTo(J);if($===0)return this;let W=Math.min(1,Q/$);return this.slerp(J,W),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(J){return this._x*J._x+this._y*J._y+this._z*J._z+this._w*J._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let J=this.length();if(J===0)this._x=0,this._y=0,this._z=0,this._w=1;else J=1/J,this._x=this._x*J,this._y=this._y*J,this._z=this._z*J,this._w=this._w*J;return this._onChangeCallback(),this}multiply(J){return this.multiplyQuaternions(this,J)}premultiply(J){return this.multiplyQuaternions(J,this)}multiplyQuaternions(J,Q){let{_x:$,_y:W,_z:Z,_w:K}=J,H=Q._x,Y=Q._y,X=Q._z,U=Q._w;return this._x=$*U+K*H+W*X-Z*Y,this._y=W*U+K*Y+Z*H-$*X,this._z=Z*U+K*X+$*Y-W*H,this._w=K*U-$*H-W*Y-Z*X,this._onChangeCallback(),this}slerp(J,Q){let{_x:$,_y:W,_z:Z,_w:K}=J,H=this.dot(J);if(H<0)$=-$,W=-W,Z=-Z,K=-K,H=-H;let Y=1-Q;if(H<0.9995){let X=Math.acos(H),U=Math.sin(X);Y=Math.sin(Y*X)/U,Q=Math.sin(Q*X)/U,this._x=this._x*Y+$*Q,this._y=this._y*Y+W*Q,this._z=this._z*Y+Z*Q,this._w=this._w*Y+K*Q,this._onChangeCallback()}else this._x=this._x*Y+$*Q,this._y=this._y*Y+W*Q,this._z=this._z*Y+Z*Q,this._w=this._w*Y+K*Q,this.normalize();return this}slerpQuaternions(J,Q,$){return this.copy(J).slerp(Q,$)}random(){let J=2*Math.PI*Math.random(),Q=2*Math.PI*Math.random(),$=Math.random(),W=Math.sqrt(1-$),Z=Math.sqrt($);return this.set(W*Math.sin(J),W*Math.cos(J),Z*Math.sin(Q),Z*Math.cos(Q))}equals(J){return J._x===this._x&&J._y===this._y&&J._z===this._z&&J._w===this._w}fromArray(J,Q=0){return this._x=J[Q],this._y=J[Q+1],this._z=J[Q+2],this._w=J[Q+3],this._onChangeCallback(),this}toArray(J=[],Q=0){return J[Q]=this._x,J[Q+1]=this._y,J[Q+2]=this._z,J[Q+3]=this._w,J}fromBufferAttribute(J,Q){return this._x=J.getX(Q),this._y=J.getY(Q),this._z=J.getZ(Q),this._w=J.getW(Q),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(J){return this._onChangeCallback=J,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class x{static{this.prototype.isVector3=!0}constructor(J=0,Q=0,$=0){this.x=J,this.y=Q,this.z=$}set(J,Q,$){if($===void 0)$=this.z;return this.x=J,this.y=Q,this.z=$,this}setScalar(J){return this.x=J,this.y=J,this.z=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setZ(J){return this.z=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;case 2:this.z=Q;break;default:throw Error("THREE.Vector3: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error("THREE.Vector3: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(J){return this.x=J.x,this.y=J.y,this.z=J.z,this}add(J){return this.x+=J.x,this.y+=J.y,this.z+=J.z,this}addScalar(J){return this.x+=J,this.y+=J,this.z+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this.z=J.z+Q.z,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this.z+=J.z*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this.z-=J.z,this}subScalar(J){return this.x-=J,this.y-=J,this.z-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this.z=J.z-Q.z,this}multiply(J){return this.x*=J.x,this.y*=J.y,this.z*=J.z,this}multiplyScalar(J){return this.x*=J,this.y*=J,this.z*=J,this}multiplyVectors(J,Q){return this.x=J.x*Q.x,this.y=J.y*Q.y,this.z=J.z*Q.z,this}applyEuler(J){return this.applyQuaternion(G$.setFromEuler(J))}applyAxisAngle(J,Q){return this.applyQuaternion(G$.setFromAxisAngle(J,Q))}applyMatrix3(J){let Q=this.x,$=this.y,W=this.z,Z=J.elements;return this.x=Z[0]*Q+Z[3]*$+Z[6]*W,this.y=Z[1]*Q+Z[4]*$+Z[7]*W,this.z=Z[2]*Q+Z[5]*$+Z[8]*W,this}applyNormalMatrix(J){return this.applyMatrix3(J).normalize()}applyMatrix4(J){let Q=this.x,$=this.y,W=this.z,Z=J.elements,K=1/(Z[3]*Q+Z[7]*$+Z[11]*W+Z[15]);return this.x=(Z[0]*Q+Z[4]*$+Z[8]*W+Z[12])*K,this.y=(Z[1]*Q+Z[5]*$+Z[9]*W+Z[13])*K,this.z=(Z[2]*Q+Z[6]*$+Z[10]*W+Z[14])*K,this}applyQuaternion(J){let Q=this.x,$=this.y,W=this.z,Z=J.x,K=J.y,H=J.z,Y=J.w,X=2*(K*W-H*$),U=2*(H*Q-Z*W),F=2*(Z*$-K*Q);return this.x=Q+Y*X+K*F-H*U,this.y=$+Y*U+H*X-Z*F,this.z=W+Y*F+Z*U-K*X,this}project(J){return this.applyMatrix4(J.matrixWorldInverse).applyMatrix4(J.projectionMatrix)}unproject(J){return this.applyMatrix4(J.projectionMatrixInverse).applyMatrix4(J.matrixWorld)}transformDirection(J){let Q=this.x,$=this.y,W=this.z,Z=J.elements;return this.x=Z[0]*Q+Z[4]*$+Z[8]*W,this.y=Z[1]*Q+Z[5]*$+Z[9]*W,this.z=Z[2]*Q+Z[6]*$+Z[10]*W,this.normalize()}divide(J){return this.x/=J.x,this.y/=J.y,this.z/=J.z,this}divideScalar(J){return this.multiplyScalar(1/J)}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this.z=Math.min(this.z,J.z),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this.z=Math.max(this.z,J.z),this}clamp(J,Q){return this.x=c0(this.x,J.x,Q.x),this.y=c0(this.y,J.y,Q.y),this.z=c0(this.z,J.z,Q.z),this}clampScalar(J,Q){return this.x=c0(this.x,J,Q),this.y=c0(this.y,J,Q),this.z=c0(this.z,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(c0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(J){return this.x*J.x+this.y*J.y+this.z*J.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this.z+=(J.z-this.z)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this.z=J.z+(Q.z-J.z)*$,this}cross(J){return this.crossVectors(this,J)}crossVectors(J,Q){let{x:$,y:W,z:Z}=J,K=Q.x,H=Q.y,Y=Q.z;return this.x=W*Y-Z*H,this.y=Z*K-$*Y,this.z=$*H-W*K,this}projectOnVector(J){let Q=J.lengthSq();if(Q===0)return this.set(0,0,0);let $=J.dot(this)/Q;return this.copy(J).multiplyScalar($)}projectOnPlane(J){return t7.copy(this).projectOnVector(J),this.sub(t7)}reflect(J){return this.sub(t7.copy(J).multiplyScalar(2*this.dot(J)))}angleTo(J){let Q=Math.sqrt(this.lengthSq()*J.lengthSq());if(Q===0)return Math.PI/2;let $=this.dot(J)/Q;return Math.acos(c0($,-1,1))}distanceTo(J){return Math.sqrt(this.distanceToSquared(J))}distanceToSquared(J){let Q=this.x-J.x,$=this.y-J.y,W=this.z-J.z;return Q*Q+$*$+W*W}manhattanDistanceTo(J){return Math.abs(this.x-J.x)+Math.abs(this.y-J.y)+Math.abs(this.z-J.z)}setFromSpherical(J){return this.setFromSphericalCoords(J.radius,J.phi,J.theta)}setFromSphericalCoords(J,Q,$){let W=Math.sin(Q)*J;return this.x=W*Math.sin($),this.y=Math.cos(Q)*J,this.z=W*Math.cos($),this}setFromCylindrical(J){return this.setFromCylindricalCoords(J.radius,J.theta,J.y)}setFromCylindricalCoords(J,Q,$){return this.x=J*Math.sin(Q),this.y=$,this.z=J*Math.cos(Q),this}setFromMatrixPosition(J){let Q=J.elements;return this.x=Q[12],this.y=Q[13],this.z=Q[14],this}setFromMatrixScale(J){let Q=this.setFromMatrixColumn(J,0).length(),$=this.setFromMatrixColumn(J,1).length(),W=this.setFromMatrixColumn(J,2).length();return this.x=Q,this.y=$,this.z=W,this}setFromMatrixColumn(J,Q){return this.fromArray(J.elements,Q*4)}setFromMatrix3Column(J,Q){return this.fromArray(J.elements,Q*3)}setFromEuler(J){return this.x=J._x,this.y=J._y,this.z=J._z,this}setFromColor(J){return this.x=J.r,this.y=J.g,this.z=J.b,this}equals(J){return J.x===this.x&&J.y===this.y&&J.z===this.z}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this.z=J[Q+2],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J[Q+2]=this.z,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this.z=J.getZ(Q),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let J=Math.random()*Math.PI*2,Q=Math.random()*2-1,$=Math.sqrt(1-Q*Q);return this.x=$*Math.cos(J),this.y=Q,this.z=$*Math.sin(J),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}var t7=new x,G$=new F9;class f0{static{this.prototype.isMatrix3=!0}constructor(J,Q,$,W,Z,K,H,Y,X){if(this.elements=[1,0,0,0,1,0,0,0,1],J!==void 0)this.set(J,Q,$,W,Z,K,H,Y,X)}set(J,Q,$,W,Z,K,H,Y,X){let U=this.elements;return U[0]=J,U[1]=W,U[2]=H,U[3]=Q,U[4]=Z,U[5]=Y,U[6]=$,U[7]=K,U[8]=X,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(J){let Q=this.elements,$=J.elements;return Q[0]=$[0],Q[1]=$[1],Q[2]=$[2],Q[3]=$[3],Q[4]=$[4],Q[5]=$[5],Q[6]=$[6],Q[7]=$[7],Q[8]=$[8],this}extractBasis(J,Q,$){return J.setFromMatrix3Column(this,0),Q.setFromMatrix3Column(this,1),$.setFromMatrix3Column(this,2),this}setFromMatrix4(J){let Q=J.elements;return this.set(Q[0],Q[4],Q[8],Q[1],Q[5],Q[9],Q[2],Q[6],Q[10]),this}multiply(J){return this.multiplyMatrices(this,J)}premultiply(J){return this.multiplyMatrices(J,this)}multiplyMatrices(J,Q){let $=J.elements,W=Q.elements,Z=this.elements,K=$[0],H=$[3],Y=$[6],X=$[1],U=$[4],F=$[7],E=$[2],G=$[5],q=$[8],k=W[0],z=W[3],N=W[6],D=W[1],I=W[4],_=W[7],B=W[2],A=W[5],T=W[8];return Z[0]=K*k+H*D+Y*B,Z[3]=K*z+H*I+Y*A,Z[6]=K*N+H*_+Y*T,Z[1]=X*k+U*D+F*B,Z[4]=X*z+U*I+F*A,Z[7]=X*N+U*_+F*T,Z[2]=E*k+G*D+q*B,Z[5]=E*z+G*I+q*A,Z[8]=E*N+G*_+q*T,this}multiplyScalar(J){let Q=this.elements;return Q[0]*=J,Q[3]*=J,Q[6]*=J,Q[1]*=J,Q[4]*=J,Q[7]*=J,Q[2]*=J,Q[5]*=J,Q[8]*=J,this}determinant(){let J=this.elements,Q=J[0],$=J[1],W=J[2],Z=J[3],K=J[4],H=J[5],Y=J[6],X=J[7],U=J[8];return Q*K*U-Q*H*X-$*Z*U+$*H*Y+W*Z*X-W*K*Y}invert(){let J=this.elements,Q=J[0],$=J[1],W=J[2],Z=J[3],K=J[4],H=J[5],Y=J[6],X=J[7],U=J[8],F=U*K-H*X,E=H*Y-U*Z,G=X*Z-K*Y,q=Q*F+$*E+W*G;if(q===0)return this.set(0,0,0,0,0,0,0,0,0);let k=1/q;return J[0]=F*k,J[1]=(W*X-U*$)*k,J[2]=(H*$-W*K)*k,J[3]=E*k,J[4]=(U*Q-W*Y)*k,J[5]=(W*Z-H*Q)*k,J[6]=G*k,J[7]=($*Y-X*Q)*k,J[8]=(K*Q-$*Z)*k,this}transpose(){let J,Q=this.elements;return J=Q[1],Q[1]=Q[3],Q[3]=J,J=Q[2],Q[2]=Q[6],Q[6]=J,J=Q[5],Q[5]=Q[7],Q[7]=J,this}getNormalMatrix(J){return this.setFromMatrix4(J).invert().transpose()}transposeIntoArray(J){let Q=this.elements;return J[0]=Q[0],J[1]=Q[3],J[2]=Q[6],J[3]=Q[1],J[4]=Q[4],J[5]=Q[7],J[6]=Q[2],J[7]=Q[5],J[8]=Q[8],this}setUvTransform(J,Q,$,W,Z,K,H){let Y=Math.cos(Z),X=Math.sin(Z);return this.set($*Y,$*X,-$*(Y*K+X*H)+K+J,-W*X,W*Y,-W*(-X*K+Y*H)+H+Q,0,0,1),this}scale(J,Q){return I8("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(e7.makeScale(J,Q)),this}rotate(J){return I8("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(e7.makeRotation(-J)),this}translate(J,Q){return I8("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(e7.makeTranslation(J,Q)),this}makeTranslation(J,Q){if(J.isVector2)this.set(1,0,J.x,0,1,J.y,0,0,1);else this.set(1,0,J,0,1,Q,0,0,1);return this}makeRotation(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,-$,0,$,Q,0,0,0,1),this}makeScale(J,Q){return this.set(J,0,0,0,Q,0,0,0,1),this}equals(J){let Q=this.elements,$=J.elements;for(let W=0;W<9;W++)if(Q[W]!==$[W])return!1;return!0}fromArray(J,Q=0){for(let $=0;$<9;$++)this.elements[$]=J[$+Q];return this}toArray(J=[],Q=0){let $=this.elements;return J[Q]=$[0],J[Q+1]=$[1],J[Q+2]=$[2],J[Q+3]=$[3],J[Q+4]=$[4],J[Q+5]=$[5],J[Q+6]=$[6],J[Q+7]=$[7],J[Q+8]=$[8],J}clone(){return new this.constructor().fromArray(this.elements)}}var e7=new f0,N$=new f0().set(0.4123908,0.3575843,0.1804808,0.212639,0.7151687,0.0721923,0.0193308,0.1191948,0.9505322),E$=new f0().set(3.2409699,-1.5373832,-0.4986108,-0.9692436,1.8759675,0.0415551,0.0556301,-0.203977,1.0569715);function iZ(){let J={enabled:!0,workingColorSpace:"srgb-linear",spaces:{},convert:function(Z,K,H){if(this.enabled===!1||K===H||!K||!H)return Z;if(this.spaces[K].transfer==="srgb")Z.r=G9(Z.r),Z.g=G9(Z.g),Z.b=G9(Z.b);if(this.spaces[K].primaries!==this.spaces[H].primaries)Z.applyMatrix3(this.spaces[K].toXYZ),Z.applyMatrix3(this.spaces[H].fromXYZ);if(this.spaces[H].transfer==="srgb")Z.r=Y8(Z.r),Z.g=Y8(Z.g),Z.b=Y8(Z.b);return Z},workingToColorSpace:function(Z,K){return this.convert(Z,this.workingColorSpace,K)},colorSpaceToWorking:function(Z,K){return this.convert(Z,K,this.workingColorSpace)},getPrimaries:function(Z){return this.spaces[Z].primaries},getTransfer:function(Z){if(Z==="")return"linear";return this.spaces[Z].transfer},getToneMappingMode:function(Z){return this.spaces[Z].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(Z,K=this.workingColorSpace){return Z.fromArray(this.spaces[K].luminanceCoefficients)},define:function(Z){Object.assign(this.spaces,Z)},_getMatrix:function(Z,K,H){return Z.copy(this.spaces[H].fromXYZ).multiply(this.spaces[K].toXYZ)},_getDrawingBufferColorSpace:function(Z){return this.spaces[Z].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(Z=this.workingColorSpace){return this.spaces[Z].workingColorSpaceConfig.unpackColorSpace}},Q=[0.64,0.33,0.3,0.6,0.15,0.06],$=[0.2126,0.7152,0.0722],W=[0.3127,0.329];return J.define({["srgb-linear"]:{primaries:Q,whitePoint:W,transfer:"linear",toXYZ:N$,fromXYZ:E$,luminanceCoefficients:$,workingColorSpaceConfig:{unpackColorSpace:"srgb"},outputColorSpaceConfig:{drawingBufferColorSpace:"srgb"}},["srgb"]:{primaries:Q,whitePoint:W,transfer:"srgb",toXYZ:N$,fromXYZ:E$,luminanceCoefficients:$,outputColorSpaceConfig:{drawingBufferColorSpace:"srgb"}}}),J}var u0=iZ();function G9(J){return J<0.04045?J*0.0773993808:Math.pow(J*0.9478672986+0.0521327014,2.4)}function Y8(J){return J<0.0031308?J*12.92:1.055*Math.pow(J,0.41666)-0.055}var s9;class zQ{static getDataURL(J,Q="image/png"){if(/^data:/i.test(J.src))return J.src;if(typeof HTMLCanvasElement>"u")return J.src;let $;if(J instanceof HTMLCanvasElement)$=J;else{if(s9===void 0)s9=A8("canvas");s9.width=J.width,s9.height=J.height;let W=s9.getContext("2d");if(J instanceof ImageData)W.putImageData(J,0,0);else W.drawImage(J,0,0,J.width,J.height);$=s9}return $.toDataURL(Q)}static sRGBToLinear(J){if(typeof HTMLImageElement<"u"&&J instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&J instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&J instanceof ImageBitmap){let Q=A8("canvas");Q.width=J.width,Q.height=J.height;let $=Q.getContext("2d");$.drawImage(J,0,0,J.width,J.height);let W=$.getImageData(0,0,J.width,J.height),Z=W.data;for(let K=0;K<Z.length;K++)Z[K]=G9(Z[K]/255)*255;return $.putImageData(W,0,0),Q}else if(J.data){let Q=J.data.slice(0);for(let $=0;$<Q.length;$++)if(Q instanceof Uint8Array||Q instanceof Uint8ClampedArray)Q[$]=Math.floor(G9(Q[$]/255)*255);else Q[$]=G9(Q[$]);return{data:Q,width:J.width,height:J.height}}else return S0("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),J}}var oZ=0;class j8{constructor(J=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:oZ++}),this.uuid=S8(),this.data=J,this.dataReady=!0,this.version=0}getSize(J){let Q=this.data;if(typeof HTMLVideoElement<"u"&&Q instanceof HTMLVideoElement)J.set(Q.videoWidth,Q.videoHeight,0);else if(typeof VideoFrame<"u"&&Q instanceof VideoFrame)J.set(Q.displayWidth,Q.displayHeight,0);else if(Q!==null)J.set(Q.width||0,Q.height||0,Q.depth||0);else J.set(0,0,0);return J}set needsUpdate(J){if(J===!0)this.version++}toJSON(J){let Q=J===void 0||typeof J==="string";if(!Q&&J.images[this.uuid]!==void 0)return J.images[this.uuid];let $={uuid:this.uuid,url:""},W=this.data;if(W!==null){let Z;if(Array.isArray(W)){Z=[];for(let K=0,H=W.length;K<H;K++)if(W[K].isDataTexture)Z.push(J6(W[K].image));else Z.push(J6(W[K]))}else Z=J6(W);$.url=Z}if(!Q)J.images[this.uuid]=$;return $}}function J6(J){if(typeof HTMLImageElement<"u"&&J instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&J instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&J instanceof ImageBitmap)return zQ.getDataURL(J);else if(J.data)return{data:Array.from(J.data),width:J.width,height:J.height,type:J.data.constructor.name};else return S0("Texture: Unable to serialize Texture."),{}}var aZ=0,Q6=new x;class _J extends q9{constructor(J=_J.DEFAULT_IMAGE,Q=_J.DEFAULT_MAPPING,$=1001,W=1001,Z=1006,K=1008,H=1023,Y=1009,X=_J.DEFAULT_ANISOTROPY,U=""){super();this.isTexture=!0,Object.defineProperty(this,"id",{value:aZ++}),this.uuid=S8(),this.name="",this.source=new j8(J),this.mipmaps=[],this.mapping=Q,this.channel=0,this.wrapS=$,this.wrapT=W,this.magFilter=Z,this.minFilter=K,this.anisotropy=X,this.format=H,this.internalFormat=null,this.type=Y,this.offset=new a0(0,0),this.repeat=new a0(1,1),this.center=new a0(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new f0,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=U,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=J&&J.depth&&J.depth>1?!0:!1,this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Q6).x}get height(){return this.source.getSize(Q6).y}get depth(){return this.source.getSize(Q6).z}get image(){return this.source.data}set image(J){this.source.data=J}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(J,Q){this.updateRanges.push({start:J,count:Q})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(J){return this.name=J.name,this.source=J.source,this.mipmaps=J.mipmaps.slice(0),this.mapping=J.mapping,this.channel=J.channel,this.wrapS=J.wrapS,this.wrapT=J.wrapT,this.magFilter=J.magFilter,this.minFilter=J.minFilter,this.anisotropy=J.anisotropy,this.format=J.format,this.internalFormat=J.internalFormat,this.type=J.type,this.normalized=J.normalized,this.offset.copy(J.offset),this.repeat.copy(J.repeat),this.center.copy(J.center),this.rotation=J.rotation,this.matrixAutoUpdate=J.matrixAutoUpdate,this.matrix.copy(J.matrix),this.generateMipmaps=J.generateMipmaps,this.mipmapsAutoUpdate=J.mipmapsAutoUpdate,this.premultiplyAlpha=J.premultiplyAlpha,this.flipY=J.flipY,this.unpackAlignment=J.unpackAlignment,this.colorSpace=J.colorSpace,this.renderTarget=J.renderTarget,this.isRenderTargetTexture=J.isRenderTargetTexture,this.isPMREMTexture=J.isPMREMTexture,this.isArrayTexture=J.isArrayTexture,this.userData=JSON.parse(JSON.stringify(J.userData)),this.needsUpdate=!0,this}setValues(J){for(let Q in J){let $=J[Q];if($===void 0){S0(`Texture.setValues(): parameter '${Q}' has value of undefined.`);continue}let W=this[Q];if(W===void 0){S0(`Texture.setValues(): property '${Q}' does not exist.`);continue}if(W&&$&&(W.isVector2&&$.isVector2))W.copy($);else if(W&&$&&(W.isVector3&&$.isVector3))W.copy($);else if(W&&$&&(W.isMatrix3&&$.isMatrix3))W.copy($);else this[Q]=$}}toJSON(J){let Q=J===void 0||typeof J==="string";if(!Q&&J.textures[this.uuid]!==void 0)return J.textures[this.uuid];let $={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(J).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};if(Object.keys(this.userData).length>0)$.userData=this.userData;if(!Q)J.textures[this.uuid]=$;return $}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(J){if(this.mapping!==300)return J;if(J.applyMatrix3(this.matrix),J.x<0||J.x>1)switch(this.wrapS){case 1000:J.x=J.x-Math.floor(J.x);break;case 1001:J.x=J.x<0?0:1;break;case 1002:if(Math.abs(Math.floor(J.x)%2)===1)J.x=Math.ceil(J.x)-J.x;else J.x=J.x-Math.floor(J.x);break}if(J.y<0||J.y>1)switch(this.wrapT){case 1000:J.y=J.y-Math.floor(J.y);break;case 1001:J.y=J.y<0?0:1;break;case 1002:if(Math.abs(Math.floor(J.y)%2)===1)J.y=Math.ceil(J.y)-J.y;else J.y=J.y-Math.floor(J.y);break}if(this.flipY)J.y=1-J.y;return J}set needsUpdate(J){if(J===!0)this.version++,this.source.needsUpdate=!0}set needsPMREMUpdate(J){if(J===!0)this.pmremVersion++}}_J.DEFAULT_IMAGE=null;_J.DEFAULT_MAPPING=300;_J.DEFAULT_ANISOTROPY=1;class XJ{static{this.prototype.isVector4=!0}constructor(J=0,Q=0,$=0,W=1){this.x=J,this.y=Q,this.z=$,this.w=W}get width(){return this.z}set width(J){this.z=J}get height(){return this.w}set height(J){this.w=J}set(J,Q,$,W){return this.x=J,this.y=Q,this.z=$,this.w=W,this}setScalar(J){return this.x=J,this.y=J,this.z=J,this.w=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setZ(J){return this.z=J,this}setW(J){return this.w=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;case 2:this.z=Q;break;case 3:this.w=Q;break;default:throw Error("THREE.Vector4: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error("THREE.Vector4: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(J){return this.x=J.x,this.y=J.y,this.z=J.z,this.w=J.w!==void 0?J.w:1,this}add(J){return this.x+=J.x,this.y+=J.y,this.z+=J.z,this.w+=J.w,this}addScalar(J){return this.x+=J,this.y+=J,this.z+=J,this.w+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this.z=J.z+Q.z,this.w=J.w+Q.w,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this.z+=J.z*Q,this.w+=J.w*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this.z-=J.z,this.w-=J.w,this}subScalar(J){return this.x-=J,this.y-=J,this.z-=J,this.w-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this.z=J.z-Q.z,this.w=J.w-Q.w,this}multiply(J){return this.x*=J.x,this.y*=J.y,this.z*=J.z,this.w*=J.w,this}multiplyScalar(J){return this.x*=J,this.y*=J,this.z*=J,this.w*=J,this}applyMatrix4(J){let Q=this.x,$=this.y,W=this.z,Z=this.w,K=J.elements;return this.x=K[0]*Q+K[4]*$+K[8]*W+K[12]*Z,this.y=K[1]*Q+K[5]*$+K[9]*W+K[13]*Z,this.z=K[2]*Q+K[6]*$+K[10]*W+K[14]*Z,this.w=K[3]*Q+K[7]*$+K[11]*W+K[15]*Z,this}divide(J){return this.x/=J.x,this.y/=J.y,this.z/=J.z,this.w/=J.w,this}divideScalar(J){return this.multiplyScalar(1/J)}setAxisAngleFromQuaternion(J){this.w=2*Math.acos(J.w);let Q=Math.sqrt(1-J.w*J.w);if(Q<0.0001)this.x=1,this.y=0,this.z=0;else this.x=J.x/Q,this.y=J.y/Q,this.z=J.z/Q;return this}setAxisAngleFromRotationMatrix(J){let Q,$,W,Z,K=0.01,H=0.1,Y=J.elements,X=Y[0],U=Y[4],F=Y[8],E=Y[1],G=Y[5],q=Y[9],k=Y[2],z=Y[6],N=Y[10];if(Math.abs(U-E)<0.01&&Math.abs(F-k)<0.01&&Math.abs(q-z)<0.01){if(Math.abs(U+E)<0.1&&Math.abs(F+k)<0.1&&Math.abs(q+z)<0.1&&Math.abs(X+G+N-3)<0.1)return this.set(1,0,0,0),this;Q=Math.PI;let I=(X+1)/2,_=(G+1)/2,B=(N+1)/2,A=(U+E)/4,T=(F+k)/4,O=(q+z)/4;if(I>_&&I>B)if(I<0.01)$=0,W=0.707106781,Z=0.707106781;else $=Math.sqrt(I),W=A/$,Z=T/$;else if(_>B)if(_<0.01)$=0.707106781,W=0,Z=0.707106781;else W=Math.sqrt(_),$=A/W,Z=O/W;else if(B<0.01)$=0.707106781,W=0.707106781,Z=0;else Z=Math.sqrt(B),$=T/Z,W=O/Z;return this.set($,W,Z,Q),this}let D=Math.sqrt((z-q)*(z-q)+(F-k)*(F-k)+(E-U)*(E-U));if(Math.abs(D)<0.001)D=1;return this.x=(z-q)/D,this.y=(F-k)/D,this.z=(E-U)/D,this.w=Math.acos((X+G+N-1)/2),this}setFromMatrixPosition(J){let Q=J.elements;return this.x=Q[12],this.y=Q[13],this.z=Q[14],this.w=Q[15],this}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this.z=Math.min(this.z,J.z),this.w=Math.min(this.w,J.w),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this.z=Math.max(this.z,J.z),this.w=Math.max(this.w,J.w),this}clamp(J,Q){return this.x=c0(this.x,J.x,Q.x),this.y=c0(this.y,J.y,Q.y),this.z=c0(this.z,J.z,Q.z),this.w=c0(this.w,J.w,Q.w),this}clampScalar(J,Q){return this.x=c0(this.x,J,Q),this.y=c0(this.y,J,Q),this.z=c0(this.z,J,Q),this.w=c0(this.w,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(c0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(J){return this.x*J.x+this.y*J.y+this.z*J.z+this.w*J.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this.z+=(J.z-this.z)*Q,this.w+=(J.w-this.w)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this.z=J.z+(Q.z-J.z)*$,this.w=J.w+(Q.w-J.w)*$,this}equals(J){return J.x===this.x&&J.y===this.y&&J.z===this.z&&J.w===this.w}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this.z=J[Q+2],this.w=J[Q+3],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J[Q+2]=this.z,J[Q+3]=this.w,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this.z=J.getZ(Q),this.w=J.getW(Q),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class IQ extends q9{constructor(J=1,Q=1,$={}){super();$=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:1006,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},$),this.isRenderTarget=!0,this.width=J,this.height=Q,this.depth=$.depth,this.scissor=new XJ(0,0,J,Q),this.scissorTest=!1,this.viewport=new XJ(0,0,J,Q),this.textures=[];let W=$.count;for(let Z=0;Z<W;Z++)this.textures[Z]=new _J({width:J,height:Q,depth:$.depth}),this.textures[Z].isRenderTargetTexture=!0,this.textures[Z].renderTarget=this;this._setTextureOptions($),this.depthBuffer=$.depthBuffer,this.stencilBuffer=$.stencilBuffer,this.resolveColorBuffer=$.resolveColorBuffer,this.resolveDepthBuffer=$.resolveDepthBuffer,this.resolveStencilBuffer=$.resolveStencilBuffer,this.storeMultisampledColorBuffer=$.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=$.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=$.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=$.depthTexture,this.samples=$.samples,this.multiview=$.multiview,this.useArrayDepthTexture=$.useArrayDepthTexture}_setTextureOptions(J={}){let Q={minFilter:1006,generateMipmaps:!1,flipY:!1,internalFormat:null};if(J.mapping!==void 0)Q.mapping=J.mapping;if(J.wrapS!==void 0)Q.wrapS=J.wrapS;if(J.wrapT!==void 0)Q.wrapT=J.wrapT;if(J.wrapR!==void 0)Q.wrapR=J.wrapR;if(J.magFilter!==void 0)Q.magFilter=J.magFilter;if(J.minFilter!==void 0)Q.minFilter=J.minFilter;if(J.format!==void 0)Q.format=J.format;if(J.type!==void 0)Q.type=J.type;if(J.anisotropy!==void 0)Q.anisotropy=J.anisotropy;if(J.colorSpace!==void 0)Q.colorSpace=J.colorSpace;if(J.flipY!==void 0)Q.flipY=J.flipY;if(J.generateMipmaps!==void 0)Q.generateMipmaps=J.generateMipmaps;if(J.mipmapsAutoUpdate!==void 0)Q.mipmapsAutoUpdate=J.mipmapsAutoUpdate;if(J.internalFormat!==void 0)Q.internalFormat=J.internalFormat;for(let $=0;$<this.textures.length;$++)this.textures[$].setValues(Q)}get texture(){return this.textures[0]}set texture(J){this.textures[0]=J}set depthTexture(J){if(this._depthTexture!==null&&this._depthTexture.renderTarget===this)this._depthTexture.renderTarget=null;if(J!==null&&J.renderTarget===null)J.renderTarget=this;this._depthTexture=J}get depthTexture(){return this._depthTexture}setSize(J,Q,$=1){if(this.width!==J||this.height!==Q||this.depth!==$){this.width=J,this.height=Q,this.depth=$;for(let W=0,Z=this.textures.length;W<Z;W++)if(this.textures[W].image.width=J,this.textures[W].image.height=Q,this.textures[W].image.depth=$,this.textures[W].isData3DTexture!==!0)this.textures[W].isArrayTexture=this.textures[W].image.depth>1;this.dispose()}this.viewport.set(0,0,J,Q),this.scissor.set(0,0,J,Q)}clone(){return new this.constructor().copy(this)}copy(J){this.width=J.width,this.height=J.height,this.depth=J.depth,this.scissor.copy(J.scissor),this.scissorTest=J.scissorTest,this.viewport.copy(J.viewport),this.textures.length=0;for(let Q=0,$=J.textures.length;Q<$;Q++){this.textures[Q]=J.textures[Q].clone(),this.textures[Q].isRenderTargetTexture=!0,this.textures[Q].renderTarget=this;let W=Object.assign({},J.textures[Q].image);this.textures[Q].source=new j8(W)}if(this.depthBuffer=J.depthBuffer,this.stencilBuffer=J.stencilBuffer,this.resolveColorBuffer=J.resolveColorBuffer,this.resolveDepthBuffer=J.resolveDepthBuffer,this.resolveStencilBuffer=J.resolveStencilBuffer,this.storeMultisampledColorBuffer=J.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=J.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=J.storeMultisampledStencilBuffer,J.depthTexture!==null)if(J.depthTexture.renderTarget===J){let Q=J.depthTexture.clone();Q.renderTarget=null,this.depthTexture=Q}else this.depthTexture=J.depthTexture;else this.depthTexture=null;return this.samples=J.samples,this.multiview=J.multiview,this.useArrayDepthTexture=J.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class mJ extends IQ{constructor(J=1,Q=1,$={}){super(J,Q,$);this.isWebGLRenderTarget=!0}}class C7 extends _J{constructor(J=null,Q=1,$=1,W=1){super(null);this.isDataArrayTexture=!0,this.image={data:J,width:Q,height:$,depth:W},this.magFilter=1003,this.minFilter=1003,this.wrapR=1001,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(J){return super.copy(J),this.wrapR=J.wrapR,this}addLayerUpdate(J){this.layerUpdates.add(J)}clearLayerUpdates(){this.layerUpdates.clear()}}class AQ extends _J{constructor(J=null,Q=1,$=1,W=1){super(null);this.isData3DTexture=!0,this.image={data:J,width:Q,height:$,depth:W},this.magFilter=1003,this.minFilter=1003,this.wrapR=1001,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(J){return super.copy(J),this.wrapR=J.wrapR,this}}class KJ{static{this.prototype.isMatrix4=!0}constructor(J,Q,$,W,Z,K,H,Y,X,U,F,E,G,q,k,z){if(this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],J!==void 0)this.set(J,Q,$,W,Z,K,H,Y,X,U,F,E,G,q,k,z)}set(J,Q,$,W,Z,K,H,Y,X,U,F,E,G,q,k,z){let N=this.elements;return N[0]=J,N[4]=Q,N[8]=$,N[12]=W,N[1]=Z,N[5]=K,N[9]=H,N[13]=Y,N[2]=X,N[6]=U,N[10]=F,N[14]=E,N[3]=G,N[7]=q,N[11]=k,N[15]=z,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new KJ().fromArray(this.elements)}copy(J){let Q=this.elements,$=J.elements;return Q[0]=$[0],Q[1]=$[1],Q[2]=$[2],Q[3]=$[3],Q[4]=$[4],Q[5]=$[5],Q[6]=$[6],Q[7]=$[7],Q[8]=$[8],Q[9]=$[9],Q[10]=$[10],Q[11]=$[11],Q[12]=$[12],Q[13]=$[13],Q[14]=$[14],Q[15]=$[15],this}copyPosition(J){let Q=this.elements,$=J.elements;return Q[12]=$[12],Q[13]=$[13],Q[14]=$[14],this}setFromMatrix3(J){let Q=J.elements;return this.set(Q[0],Q[3],Q[6],0,Q[1],Q[4],Q[7],0,Q[2],Q[5],Q[8],0,0,0,0,1),this}extractBasis(J,Q,$){if(this.determinantAffine()===0)return J.set(1,0,0),Q.set(0,1,0),$.set(0,0,1),this;return J.setFromMatrixColumn(this,0),Q.setFromMatrixColumn(this,1),$.setFromMatrixColumn(this,2),this}makeBasis(J,Q,$){return this.set(J.x,Q.x,$.x,0,J.y,Q.y,$.y,0,J.z,Q.z,$.z,0,0,0,0,1),this}extractRotation(J){if(J.determinantAffine()===0)return this.identity();let Q=this.elements,$=J.elements,W=1/i9.setFromMatrixColumn(J,0).length(),Z=1/i9.setFromMatrixColumn(J,1).length(),K=1/i9.setFromMatrixColumn(J,2).length();return Q[0]=$[0]*W,Q[1]=$[1]*W,Q[2]=$[2]*W,Q[3]=0,Q[4]=$[4]*Z,Q[5]=$[5]*Z,Q[6]=$[6]*Z,Q[7]=0,Q[8]=$[8]*K,Q[9]=$[9]*K,Q[10]=$[10]*K,Q[11]=0,Q[12]=0,Q[13]=0,Q[14]=0,Q[15]=1,this}makeRotationFromEuler(J){let Q=this.elements,$=J.x,W=J.y,Z=J.z,K=Math.cos($),H=Math.sin($),Y=Math.cos(W),X=Math.sin(W),U=Math.cos(Z),F=Math.sin(Z);if(J.order==="XYZ"){let E=K*U,G=K*F,q=H*U,k=H*F;Q[0]=Y*U,Q[4]=-Y*F,Q[8]=X,Q[1]=G+q*X,Q[5]=E-k*X,Q[9]=-H*Y,Q[2]=k-E*X,Q[6]=q+G*X,Q[10]=K*Y}else if(J.order==="YXZ"){let E=Y*U,G=Y*F,q=X*U,k=X*F;Q[0]=E+k*H,Q[4]=q*H-G,Q[8]=K*X,Q[1]=K*F,Q[5]=K*U,Q[9]=-H,Q[2]=G*H-q,Q[6]=k+E*H,Q[10]=K*Y}else if(J.order==="ZXY"){let E=Y*U,G=Y*F,q=X*U,k=X*F;Q[0]=E-k*H,Q[4]=-K*F,Q[8]=q+G*H,Q[1]=G+q*H,Q[5]=K*U,Q[9]=k-E*H,Q[2]=-K*X,Q[6]=H,Q[10]=K*Y}else if(J.order==="ZYX"){let E=K*U,G=K*F,q=H*U,k=H*F;Q[0]=Y*U,Q[4]=q*X-G,Q[8]=E*X+k,Q[1]=Y*F,Q[5]=k*X+E,Q[9]=G*X-q,Q[2]=-X,Q[6]=H*Y,Q[10]=K*Y}else if(J.order==="YZX"){let E=K*Y,G=K*X,q=H*Y,k=H*X;Q[0]=Y*U,Q[4]=k-E*F,Q[8]=q*F+G,Q[1]=F,Q[5]=K*U,Q[9]=-H*U,Q[2]=-X*U,Q[6]=G*F+q,Q[10]=E-k*F}else if(J.order==="XZY"){let E=K*Y,G=K*X,q=H*Y,k=H*X;Q[0]=Y*U,Q[4]=-F,Q[8]=X*U,Q[1]=E*F+k,Q[5]=K*U,Q[9]=G*F-q,Q[2]=q*F-G,Q[6]=H*U,Q[10]=k*F+E}return Q[3]=0,Q[7]=0,Q[11]=0,Q[12]=0,Q[13]=0,Q[14]=0,Q[15]=1,this}makeRotationFromQuaternion(J){return this.compose(rZ,J,tZ)}lookAt(J,Q,$){let W=this.elements;if(yJ.subVectors(J,Q),yJ.lengthSq()===0)yJ.z=1;if(yJ.normalize(),M9.crossVectors($,yJ),M9.lengthSq()===0){if(Math.abs($.z)===1)yJ.x+=0.0001;else yJ.z+=0.0001;yJ.normalize(),M9.crossVectors($,yJ)}return M9.normalize(),c8.crossVectors(yJ,M9),W[0]=M9.x,W[4]=c8.x,W[8]=yJ.x,W[1]=M9.y,W[5]=c8.y,W[9]=yJ.y,W[2]=M9.z,W[6]=c8.z,W[10]=yJ.z,this}multiply(J){return this.multiplyMatrices(this,J)}premultiply(J){return this.multiplyMatrices(J,this)}multiplyMatrices(J,Q){let $=J.elements,W=Q.elements,Z=this.elements,K=$[0],H=$[4],Y=$[8],X=$[12],U=$[1],F=$[5],E=$[9],G=$[13],q=$[2],k=$[6],z=$[10],N=$[14],D=$[3],I=$[7],_=$[11],B=$[15],A=W[0],T=W[4],O=W[8],L=W[12],y=W[1],m=W[5],S=W[9],p=W[13],t=W[2],P=W[6],c=W[10],o=W[14],v=W[3],Z0=W[7],u=W[11],a=W[15];return Z[0]=K*A+H*y+Y*t+X*v,Z[4]=K*T+H*m+Y*P+X*Z0,Z[8]=K*O+H*S+Y*c+X*u,Z[12]=K*L+H*p+Y*o+X*a,Z[1]=U*A+F*y+E*t+G*v,Z[5]=U*T+F*m+E*P+G*Z0,Z[9]=U*O+F*S+E*c+G*u,Z[13]=U*L+F*p+E*o+G*a,Z[2]=q*A+k*y+z*t+N*v,Z[6]=q*T+k*m+z*P+N*Z0,Z[10]=q*O+k*S+z*c+N*u,Z[14]=q*L+k*p+z*o+N*a,Z[3]=D*A+I*y+_*t+B*v,Z[7]=D*T+I*m+_*P+B*Z0,Z[11]=D*O+I*S+_*c+B*u,Z[15]=D*L+I*p+_*o+B*a,this}multiplyScalar(J){let Q=this.elements;return Q[0]*=J,Q[4]*=J,Q[8]*=J,Q[12]*=J,Q[1]*=J,Q[5]*=J,Q[9]*=J,Q[13]*=J,Q[2]*=J,Q[6]*=J,Q[10]*=J,Q[14]*=J,Q[3]*=J,Q[7]*=J,Q[11]*=J,Q[15]*=J,this}determinant(){let J=this.elements,Q=J[0],$=J[4],W=J[8],Z=J[12],K=J[1],H=J[5],Y=J[9],X=J[13],U=J[2],F=J[6],E=J[10],G=J[14],q=J[3],k=J[7],z=J[11],N=J[15],D=Y*G-X*E,I=H*G-X*F,_=H*E-Y*F,B=K*G-X*U,A=K*E-Y*U,T=K*F-H*U;return Q*(k*D-z*I+N*_)-$*(q*D-z*B+N*A)+W*(q*I-k*B+N*T)-Z*(q*_-k*A+z*T)}determinantAffine(){let J=this.elements,Q=J[0],$=J[4],W=J[8],Z=J[1],K=J[5],H=J[9],Y=J[2],X=J[6],U=J[10];return Q*(K*U-H*X)-$*(Z*U-H*Y)+W*(Z*X-K*Y)}transpose(){let J=this.elements,Q;return Q=J[1],J[1]=J[4],J[4]=Q,Q=J[2],J[2]=J[8],J[8]=Q,Q=J[6],J[6]=J[9],J[9]=Q,Q=J[3],J[3]=J[12],J[12]=Q,Q=J[7],J[7]=J[13],J[13]=Q,Q=J[11],J[11]=J[14],J[14]=Q,this}setPosition(J,Q,$){let W=this.elements;if(J.isVector3)W[12]=J.x,W[13]=J.y,W[14]=J.z;else W[12]=J,W[13]=Q,W[14]=$;return this}invert(){let J=this.elements,Q=J[0],$=J[1],W=J[2],Z=J[3],K=J[4],H=J[5],Y=J[6],X=J[7],U=J[8],F=J[9],E=J[10],G=J[11],q=J[12],k=J[13],z=J[14],N=J[15],D=Q*H-$*K,I=Q*Y-W*K,_=Q*X-Z*K,B=$*Y-W*H,A=$*X-Z*H,T=W*X-Z*Y,O=U*k-F*q,L=U*z-E*q,y=U*N-G*q,m=F*z-E*k,S=F*N-G*k,p=E*N-G*z,t=D*p-I*S+_*m+B*y-A*L+T*O;if(t===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let P=1/t;return J[0]=(H*p-Y*S+X*m)*P,J[1]=(W*S-$*p-Z*m)*P,J[2]=(k*T-z*A+N*B)*P,J[3]=(E*A-F*T-G*B)*P,J[4]=(Y*y-K*p-X*L)*P,J[5]=(Q*p-W*y+Z*L)*P,J[6]=(z*_-q*T-N*I)*P,J[7]=(U*T-E*_+G*I)*P,J[8]=(K*S-H*y+X*O)*P,J[9]=($*y-Q*S-Z*O)*P,J[10]=(q*A-k*_+N*D)*P,J[11]=(F*_-U*A-G*D)*P,J[12]=(H*L-K*m-Y*O)*P,J[13]=(Q*m-$*L+W*O)*P,J[14]=(k*I-q*B-z*D)*P,J[15]=(U*B-F*I+E*D)*P,this}scale(J){let Q=this.elements,$=J.x,W=J.y,Z=J.z;return Q[0]*=$,Q[4]*=W,Q[8]*=Z,Q[1]*=$,Q[5]*=W,Q[9]*=Z,Q[2]*=$,Q[6]*=W,Q[10]*=Z,Q[3]*=$,Q[7]*=W,Q[11]*=Z,this}getMaxScaleOnAxis(){let J=this.elements,Q=J[0]*J[0]+J[1]*J[1]+J[2]*J[2],$=J[4]*J[4]+J[5]*J[5]+J[6]*J[6],W=J[8]*J[8]+J[9]*J[9]+J[10]*J[10];return Math.sqrt(Math.max(Q,$,W))}makeTranslation(J,Q,$){if(J.isVector3)this.set(1,0,0,J.x,0,1,0,J.y,0,0,1,J.z,0,0,0,1);else this.set(1,0,0,J,0,1,0,Q,0,0,1,$,0,0,0,1);return this}makeRotationX(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(1,0,0,0,0,Q,-$,0,0,$,Q,0,0,0,0,1),this}makeRotationY(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,0,$,0,0,1,0,0,-$,0,Q,0,0,0,0,1),this}makeRotationZ(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,-$,0,0,$,Q,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(J,Q){let $=Math.cos(Q),W=Math.sin(Q),Z=1-$,K=J.x,H=J.y,Y=J.z,X=Z*K,U=Z*H;return this.set(X*K+$,X*H-W*Y,X*Y+W*H,0,X*H+W*Y,U*H+$,U*Y-W*K,0,X*Y-W*H,U*Y+W*K,Z*Y*Y+$,0,0,0,0,1),this}makeScale(J,Q,$){return this.set(J,0,0,0,0,Q,0,0,0,0,$,0,0,0,0,1),this}makeShear(J,Q,$,W,Z,K){return this.set(1,$,Z,0,J,1,K,0,Q,W,1,0,0,0,0,1),this}compose(J,Q,$){let W=this.elements,Z=Q._x,K=Q._y,H=Q._z,Y=Q._w,X=Z+Z,U=K+K,F=H+H,E=Z*X,G=Z*U,q=Z*F,k=K*U,z=K*F,N=H*F,D=Y*X,I=Y*U,_=Y*F,B=$.x,A=$.y,T=$.z;return W[0]=(1-(k+N))*B,W[1]=(G+_)*B,W[2]=(q-I)*B,W[3]=0,W[4]=(G-_)*A,W[5]=(1-(E+N))*A,W[6]=(z+D)*A,W[7]=0,W[8]=(q+I)*T,W[9]=(z-D)*T,W[10]=(1-(E+k))*T,W[11]=0,W[12]=J.x,W[13]=J.y,W[14]=J.z,W[15]=1,this}decompose(J,Q,$){let W=this.elements;J.x=W[12],J.y=W[13],J.z=W[14];let Z=this.determinantAffine();if(Z===0)return $.set(1,1,1),Q.identity(),this;let K=i9.set(W[0],W[1],W[2]).length(),H=i9.set(W[4],W[5],W[6]).length(),Y=i9.set(W[8],W[9],W[10]).length();if(Z<0)K=-K;nJ.copy(this);let X=1/K,U=1/H,F=1/Y;return nJ.elements[0]*=X,nJ.elements[1]*=X,nJ.elements[2]*=X,nJ.elements[4]*=U,nJ.elements[5]*=U,nJ.elements[6]*=U,nJ.elements[8]*=F,nJ.elements[9]*=F,nJ.elements[10]*=F,Q.setFromRotationMatrix(nJ),$.x=K,$.y=H,$.z=Y,this}makePerspective(J,Q,$,W,Z,K,H=2000,Y=!1){let X=this.elements,U=2*Z/(Q-J),F=2*Z/($-W),E=(Q+J)/(Q-J),G=($+W)/($-W),q,k;if(Y)q=Z/(K-Z),k=K*Z/(K-Z);else if(H===2000)q=-(K+Z)/(K-Z),k=-2*K*Z/(K-Z);else if(H===2001)q=-K/(K-Z),k=-K*Z/(K-Z);else throw Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+H);return X[0]=U,X[4]=0,X[8]=E,X[12]=0,X[1]=0,X[5]=F,X[9]=G,X[13]=0,X[2]=0,X[6]=0,X[10]=q,X[14]=k,X[3]=0,X[7]=0,X[11]=-1,X[15]=0,this}makeOrthographic(J,Q,$,W,Z,K,H=2000,Y=!1){let X=this.elements,U=2/(Q-J),F=2/($-W),E=-(Q+J)/(Q-J),G=-($+W)/($-W),q,k;if(Y)q=1/(K-Z),k=K/(K-Z);else if(H===2000)q=-2/(K-Z),k=-(K+Z)/(K-Z);else if(H===2001)q=-1/(K-Z),k=-Z/(K-Z);else throw Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+H);return X[0]=U,X[4]=0,X[8]=0,X[12]=E,X[1]=0,X[5]=F,X[9]=0,X[13]=G,X[2]=0,X[6]=0,X[10]=q,X[14]=k,X[3]=0,X[7]=0,X[11]=0,X[15]=1,this}equals(J){let Q=this.elements,$=J.elements;for(let W=0;W<16;W++)if(Q[W]!==$[W])return!1;return!0}fromArray(J,Q=0){for(let $=0;$<16;$++)this.elements[$]=J[$+Q];return this}toArray(J=[],Q=0){let $=this.elements;return J[Q]=$[0],J[Q+1]=$[1],J[Q+2]=$[2],J[Q+3]=$[3],J[Q+4]=$[4],J[Q+5]=$[5],J[Q+6]=$[6],J[Q+7]=$[7],J[Q+8]=$[8],J[Q+9]=$[9],J[Q+10]=$[10],J[Q+11]=$[11],J[Q+12]=$[12],J[Q+13]=$[13],J[Q+14]=$[14],J[Q+15]=$[15],J}}var i9=new x,nJ=new KJ,rZ=new x(0,0,0),tZ=new x(1,1,1),M9=new x,c8=new x,yJ=new x,q$=new KJ,F$=new F9;class z9{constructor(J=0,Q=0,$=0,W=z9.DEFAULT_ORDER){this.isEuler=!0,this._x=J,this._y=Q,this._z=$,this._order=W}get x(){return this._x}set x(J){this._x=J,this._onChangeCallback()}get y(){return this._y}set y(J){this._y=J,this._onChangeCallback()}get z(){return this._z}set z(J){this._z=J,this._onChangeCallback()}get order(){return this._order}set order(J){this._order=J,this._onChangeCallback()}set(J,Q,$,W=this._order){return this._x=J,this._y=Q,this._z=$,this._order=W,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(J){return this._x=J._x,this._y=J._y,this._z=J._z,this._order=J._order,this._onChangeCallback(),this}setFromRotationMatrix(J,Q=this._order,$=!0){let W=J.elements,Z=W[0],K=W[4],H=W[8],Y=W[1],X=W[5],U=W[9],F=W[2],E=W[6],G=W[10];switch(Q){case"XYZ":if(this._y=Math.asin(c0(H,-1,1)),Math.abs(H)<0.9999999)this._x=Math.atan2(-U,G),this._z=Math.atan2(-K,Z);else this._x=Math.atan2(E,X),this._z=0;break;case"YXZ":if(this._x=Math.asin(-c0(U,-1,1)),Math.abs(U)<0.9999999)this._y=Math.atan2(H,G),this._z=Math.atan2(Y,X);else this._y=Math.atan2(-F,Z),this._z=0;break;case"ZXY":if(this._x=Math.asin(c0(E,-1,1)),Math.abs(E)<0.9999999)this._y=Math.atan2(-F,G),this._z=Math.atan2(-K,X);else this._y=0,this._z=Math.atan2(Y,Z);break;case"ZYX":if(this._y=Math.asin(-c0(F,-1,1)),Math.abs(F)<0.9999999)this._x=Math.atan2(E,G),this._z=Math.atan2(Y,Z);else this._x=0,this._z=Math.atan2(-K,X);break;case"YZX":if(this._z=Math.asin(c0(Y,-1,1)),Math.abs(Y)<0.9999999)this._x=Math.atan2(-U,X),this._y=Math.atan2(-F,Z);else this._x=0,this._y=Math.atan2(H,G);break;case"XZY":if(this._z=Math.asin(-c0(K,-1,1)),Math.abs(K)<0.9999999)this._x=Math.atan2(E,X),this._y=Math.atan2(H,Z);else this._x=Math.atan2(-U,G),this._y=0;break;default:S0("Euler: .setFromRotationMatrix() encountered an unknown order: "+Q)}if(this._order=Q,$===!0)this._onChangeCallback();return this}setFromQuaternion(J,Q,$){return q$.makeRotationFromQuaternion(J),this.setFromRotationMatrix(q$,Q,$)}setFromVector3(J,Q=this._order){return this.set(J.x,J.y,J.z,Q)}reorder(J){return F$.setFromEuler(this),this.setFromQuaternion(F$,J)}equals(J){return J._x===this._x&&J._y===this._y&&J._z===this._z&&J._order===this._order}fromArray(J){if(this._x=J[0],this._y=J[1],this._z=J[2],J[3]!==void 0)this._order=J[3];return this._onChangeCallback(),this}toArray(J=[],Q=0){return J[Q]=this._x,J[Q+1]=this._y,J[Q+2]=this._z,J[Q+3]=this._order,J}_onChange(J){return this._onChangeCallback=J,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}z9.DEFAULT_ORDER="XYZ";class w7{constructor(){this.mask=1}set(J){this.mask=(1<<J|0)>>>0}enable(J){this.mask|=1<<J|0}enableAll(){this.mask=-1}toggle(J){this.mask^=1<<J|0}disable(J){this.mask&=~(1<<J|0)}disableAll(){this.mask=0}test(J){return(this.mask&J.mask)!==0}isEnabled(J){return(this.mask&(1<<J|0))!==0}}var eZ=0,D$=new x,o9=new F9,K9=new KJ,n8=new x,k8=new x,JK=new x,QK=new F9,O$=new x(1,0,0),R$=new x(0,1,0),M$=new x(0,0,1),k$={type:"added"},$K={type:"removed"},a9={type:"childadded",child:null},$6={type:"childremoved",child:null};class PJ extends q9{constructor(){super();this.isObject3D=!0,Object.defineProperty(this,"id",{value:eZ++}),this.uuid=S8(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=PJ.DEFAULT_UP.clone();let J=new x,Q=new z9,$=new F9,W=new x(1,1,1);function Z(){$.setFromEuler(Q,!1)}function K(){Q.setFromQuaternion($,void 0,!1)}Q._onChange(Z),$._onChange(K),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:J},rotation:{configurable:!0,enumerable:!0,value:Q},quaternion:{configurable:!0,enumerable:!0,value:$},scale:{configurable:!0,enumerable:!0,value:W},modelViewMatrix:{value:new KJ},normalMatrix:{value:new f0}}),this.matrix=new KJ,this.matrixWorld=new KJ,this.matrixAutoUpdate=PJ.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=PJ.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new w7,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(J){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrix.premultiply(J),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null)this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(J){return this.quaternion.premultiply(J),this}setRotationFromAxisAngle(J,Q){this.quaternion.setFromAxisAngle(J,Q)}setRotationFromEuler(J){this.quaternion.setFromEuler(J,!0)}setRotationFromMatrix(J){this.quaternion.setFromRotationMatrix(J)}setRotationFromQuaternion(J){this.quaternion.copy(J)}rotateOnAxis(J,Q){return o9.setFromAxisAngle(J,Q),this.quaternion.multiply(o9),this}rotateOnWorldAxis(J,Q){return o9.setFromAxisAngle(J,Q),this.quaternion.premultiply(o9),this}rotateX(J){return this.rotateOnAxis(O$,J)}rotateY(J){return this.rotateOnAxis(R$,J)}rotateZ(J){return this.rotateOnAxis(M$,J)}translateOnAxis(J,Q){return D$.copy(J).applyQuaternion(this.quaternion),this.position.add(D$.multiplyScalar(Q)),this}translateX(J){return this.translateOnAxis(O$,J)}translateY(J){return this.translateOnAxis(R$,J)}translateZ(J){return this.translateOnAxis(M$,J)}localToWorld(J){return this.updateWorldMatrix(!0,!1),J.applyMatrix4(this.matrixWorld)}worldToLocal(J){return this.updateWorldMatrix(!0,!1),J.applyMatrix4(K9.copy(this.matrixWorld).invert())}lookAt(J,Q,$){if(J.isVector3)n8.copy(J);else n8.set(J,Q,$);let W=this.parent;if(this.updateWorldMatrix(!0,!1),k8.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight)K9.lookAt(k8,n8,this.up);else K9.lookAt(n8,k8,this.up);if(this.quaternion.setFromRotationMatrix(K9),W)K9.extractRotation(W.matrixWorld),o9.setFromRotationMatrix(K9),this.quaternion.premultiply(o9.invert())}add(J){if(arguments.length>1){for(let Q=0;Q<arguments.length;Q++)this.add(arguments[Q]);return this}if(J===this)return v0("Object3D.add: object can't be added as a child of itself.",J),this;if(J&&J.isObject3D)J.removeFromParent(),J.parent=this,this.children.push(J),J.dispatchEvent(k$),a9.child=J,this.dispatchEvent(a9),a9.child=null;else v0("Object3D.add: object not an instance of THREE.Object3D.",J);return this}remove(J){if(arguments.length>1){for(let $=0;$<arguments.length;$++)this.remove(arguments[$]);return this}let Q=this.children.indexOf(J);if(Q!==-1)J.parent=null,this.children.splice(Q,1),J.dispatchEvent($K),$6.child=J,this.dispatchEvent($6),$6.child=null;return this}removeFromParent(){let J=this.parent;if(J!==null)J.remove(this);return this}clear(){return this.remove(...this.children)}attach(J){if(this.updateWorldMatrix(!0,!1),K9.copy(this.matrixWorld).invert(),J.parent!==null)J.parent.updateWorldMatrix(!0,!1),K9.multiply(J.parent.matrixWorld);return J.applyMatrix4(K9),J.removeFromParent(),J.parent=this,this.children.push(J),J.updateWorldMatrix(!1,!0),J.dispatchEvent(k$),a9.child=J,this.dispatchEvent(a9),a9.child=null,this}getObjectById(J){return this.getObjectByProperty("id",J)}getObjectByName(J){return this.getObjectByProperty("name",J)}getObjectByProperty(J,Q){if(this[J]===Q)return this;for(let $=0,W=this.children.length;$<W;$++){let K=this.children[$].getObjectByProperty(J,Q);if(K!==void 0)return K}return}getObjectsByProperty(J,Q,$=[]){if(this[J]===Q)$.push(this);let W=this.children;for(let Z=0,K=W.length;Z<K;Z++)W[Z].getObjectsByProperty(J,Q,$);return $}getWorldPosition(J){return this.updateWorldMatrix(!0,!1),J.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(J){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(k8,J,JK),J}getWorldScale(J){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(k8,QK,J),J}getWorldDirection(J){this.updateWorldMatrix(!0,!1);let Q=this.matrixWorld.elements;return J.set(Q[8],Q[9],Q[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(J){J(this);let Q=this.children;for(let $=0,W=Q.length;$<W;$++)Q[$].traverse(J)}traverseVisible(J){if(this.visible===!1)return;J(this);let Q=this.children;for(let $=0,W=Q.length;$<W;$++)Q[$].traverseVisible(J)}traverseAncestors(J){let Q=this.parent;if(Q!==null)J(Q),Q.traverseAncestors(J)}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let J=this.pivot;if(J!==null){let{x:Q,y:$,z:W}=J,Z=this.matrix.elements;Z[12]+=Q-Z[0]*Q-Z[4]*$-Z[8]*W,Z[13]+=$-Z[1]*Q-Z[5]*$-Z[9]*W,Z[14]+=W-Z[2]*Q-Z[6]*$-Z[10]*W}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(J){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||J){if(this.matrixWorldAutoUpdate===!0)if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);this.matrixWorldNeedsUpdate=!1,J=!0}let Q=this.children;for(let $=0,W=Q.length;$<W;$++)Q[$].updateMatrixWorld(J)}updateWorldMatrix(J,Q,$=!1){let W=this.parent;if(J===!0&&W!==null)W.updateWorldMatrix(!0,!1);if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||$){if(this.matrixWorldAutoUpdate===!0)if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);this.matrixWorldNeedsUpdate=!1,$=!0}if(Q===!0){let Z=this.children;for(let K=0,H=Z.length;K<H;K++)Z[K].updateWorldMatrix(!1,!0,$)}}toJSON(J){let Q=J===void 0||typeof J==="string",$={};if(Q)J={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},$.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"};let W={};if(W.uuid=this.uuid,W.type=this.type,W.name=this.name,W.castShadow=this.castShadow,W.receiveShadow=this.receiveShadow,W.visible=this.visible,W.frustumCulled=this.frustumCulled,W.renderOrder=this.renderOrder,W.static=this.static,W.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0)W.userData=this.userData;if(W.layers=this.layers.mask,W.matrix=this.matrix.toArray(),W.up=this.up.toArray(),this.pivot!==null)W.pivot=this.pivot.toArray();if(this.morphTargetDictionary!==void 0)W.morphTargetDictionary=Object.assign({},this.morphTargetDictionary);if(this.morphTargetInfluences!==void 0)W.morphTargetInfluences=this.morphTargetInfluences.slice();if(this.isInstancedMesh){if(W.type="InstancedMesh",W.count=this.count,W.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null)W.instanceColor=this.instanceColor.toJSON()}if(this.isBatchedMesh){if(W.type="BatchedMesh",W.perObjectFrustumCulled=this.perObjectFrustumCulled,W.sortObjects=this.sortObjects,W.drawRanges=this._drawRanges,W.reservedRanges=this._reservedRanges,W.geometryInfo=this._geometryInfo.map((H)=>({...H,boundingBox:H.boundingBox?H.boundingBox.toJSON():void 0,boundingSphere:H.boundingSphere?H.boundingSphere.toJSON():void 0})),W.instanceInfo=this._instanceInfo.map((H)=>({...H})),W.availableInstanceIds=this._availableInstanceIds.slice(),W.availableGeometryIds=this._availableGeometryIds.slice(),W.nextIndexStart=this._nextIndexStart,W.nextVertexStart=this._nextVertexStart,W.geometryCount=this._geometryCount,W.maxInstanceCount=this._maxInstanceCount,W.maxVertexCount=this._maxVertexCount,W.maxIndexCount=this._maxIndexCount,W.geometryInitialized=this._geometryInitialized,W.matricesTexture=this._matricesTexture.toJSON(J),W.indirectTexture=this._indirectTexture.toJSON(J),this._colorsTexture!==null)W.colorsTexture=this._colorsTexture.toJSON(J);if(this.boundingSphere!==null)W.boundingSphere=this.boundingSphere.toJSON();if(this.boundingBox!==null)W.boundingBox=this.boundingBox.toJSON()}function Z(H,Y){if(H[Y.uuid]===void 0)H[Y.uuid]=Y.toJSON(J);return Y.uuid}if(this.isScene){if(this.background){if(this.background.isColor)W.background=this.background.toJSON();else if(this.background.isTexture)W.background=this.background.toJSON(J).uuid}if(this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0)W.environment=this.environment.toJSON(J).uuid}else if(this.isMesh||this.isLine||this.isPoints){W.geometry=Z(J.geometries,this.geometry);let H=this.geometry.parameters;if(H!==void 0&&H.shapes!==void 0){let Y=H.shapes;if(Array.isArray(Y))for(let X=0,U=Y.length;X<U;X++){let F=Y[X];Z(J.shapes,F)}else Z(J.shapes,Y)}}if(this.isSkinnedMesh){if(W.bindMode=this.bindMode,W.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0)Z(J.skeletons,this.skeleton),W.skeleton=this.skeleton.uuid}if(this.material!==void 0)if(Array.isArray(this.material)){let H=[];for(let Y=0,X=this.material.length;Y<X;Y++)H.push(Z(J.materials,this.material[Y]));W.material=H}else W.material=Z(J.materials,this.material);if(this.children.length>0){W.children=[];for(let H=0;H<this.children.length;H++)W.children.push(this.children[H].toJSON(J).object)}if(this.animations.length>0){W.animations=[];for(let H=0;H<this.animations.length;H++){let Y=this.animations[H];W.animations.push(Z(J.animations,Y))}}if(Q){let H=K(J.geometries),Y=K(J.materials),X=K(J.textures),U=K(J.images),F=K(J.shapes),E=K(J.skeletons),G=K(J.animations),q=K(J.nodes);if(H.length>0)$.geometries=H;if(Y.length>0)$.materials=Y;if(X.length>0)$.textures=X;if(U.length>0)$.images=U;if(F.length>0)$.shapes=F;if(E.length>0)$.skeletons=E;if(G.length>0)$.animations=G;if(q.length>0)$.nodes=q}return $.object=W,$;function K(H){let Y=[];for(let X in H){let U=H[X];delete U.metadata,Y.push(U)}return Y}}clone(J){return new this.constructor().copy(this,J)}copy(J,Q=!0){if(this.name=J.name,this.up.copy(J.up),this.position.copy(J.position),this.rotation.order=J.rotation.order,this.quaternion.copy(J.quaternion),this.scale.copy(J.scale),this.pivot=J.pivot!==null?J.pivot.clone():null,this.matrix.copy(J.matrix),this.matrixWorld.copy(J.matrixWorld),this.matrixAutoUpdate=J.matrixAutoUpdate,this.matrixWorldAutoUpdate=J.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=J.matrixWorldNeedsUpdate,this.layers.mask=J.layers.mask,this.visible=J.visible,this.castShadow=J.castShadow,this.receiveShadow=J.receiveShadow,this.frustumCulled=J.frustumCulled,this.renderOrder=J.renderOrder,this.static=J.static,this.animations=J.animations.slice(),this.userData=JSON.parse(JSON.stringify(J.userData)),Q===!0)for(let $=0;$<J.children.length;$++){let W=J.children[$];this.add(W.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}}PJ.DEFAULT_UP=new x(0,1,0);PJ.DEFAULT_MATRIX_AUTO_UPDATE=!0;PJ.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class H8 extends PJ{constructor(){super();this.isGroup=!0,this.type="Group"}}var WK={type:"move"};class y8{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){if(this._hand===null)this._hand=new H8,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1};return this._hand}getTargetRaySpace(){if(this._targetRay===null)this._targetRay=new H8,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new x,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new x;return this._targetRay}getGripSpace(){if(this._grip===null)this._grip=new H8,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new x,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new x,this._grip.eventsEnabled=!1;return this._grip}dispatchEvent(J){if(this._targetRay!==null)this._targetRay.dispatchEvent(J);if(this._grip!==null)this._grip.dispatchEvent(J);if(this._hand!==null)this._hand.dispatchEvent(J);return this}connect(J){if(J&&J.hand){let Q=this._hand;if(Q)for(let $ of J.hand.values())this._getHandJoint(Q,$)}return this.dispatchEvent({type:"connected",data:J}),this}disconnect(J){if(this.dispatchEvent({type:"disconnected",data:J}),this._targetRay!==null)this._targetRay.visible=!1;if(this._grip!==null)this._grip.visible=!1;if(this._hand!==null)this._hand.visible=!1;return this}update(J,Q,$){let W=null,Z=null,K=null,H=this._targetRay,Y=this._grip,X=this._hand;if(J&&Q.session.visibilityState!=="visible-blurred"){if(X&&J.hand){K=!0;for(let k of J.hand.values()){let z=Q.getJointPose(k,$),N=this._getHandJoint(X,k);if(z!==null)N.matrix.fromArray(z.transform.matrix),N.matrix.decompose(N.position,N.quaternion,N.scale),N.matrixWorldNeedsUpdate=!0,N.jointRadius=z.radius;N.visible=z!==null}let U=X.joints["index-finger-tip"],F=X.joints["thumb-tip"],E=U.position.distanceTo(F.position),G=0.02,q=0.005;if(X.inputState.pinching&&E>G+q)X.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:J.handedness,target:this});else if(!X.inputState.pinching&&E<=G-q)X.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:J.handedness,target:this})}else if(Y!==null&&J.gripSpace){if(Z=Q.getPose(J.gripSpace,$),Z!==null){if(Y.matrix.fromArray(Z.transform.matrix),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldNeedsUpdate=!0,Z.linearVelocity)Y.hasLinearVelocity=!0,Y.linearVelocity.copy(Z.linearVelocity);else Y.hasLinearVelocity=!1;if(Z.angularVelocity)Y.hasAngularVelocity=!0,Y.angularVelocity.copy(Z.angularVelocity);else Y.hasAngularVelocity=!1;if(Y.eventsEnabled)Y.dispatchEvent({type:"gripUpdated",data:J,target:this})}}if(H!==null){if(W=Q.getPose(J.targetRaySpace,$),W===null&&Z!==null)W=Z;if(W!==null){if(H.matrix.fromArray(W.transform.matrix),H.matrix.decompose(H.position,H.quaternion,H.scale),H.matrixWorldNeedsUpdate=!0,W.linearVelocity)H.hasLinearVelocity=!0,H.linearVelocity.copy(W.linearVelocity);else H.hasLinearVelocity=!1;if(W.angularVelocity)H.hasAngularVelocity=!0,H.angularVelocity.copy(W.angularVelocity);else H.hasAngularVelocity=!1;this.dispatchEvent(WK)}}}if(H!==null)H.visible=W!==null;if(Y!==null)Y.visible=Z!==null;if(X!==null)X.visible=K!==null;return this}_getHandJoint(J,Q){if(J.joints[Q.jointName]===void 0){let $=new H8;$.matrixAutoUpdate=!1,$.visible=!1,J.joints[Q.jointName]=$,J.add($)}return J.joints[Q.jointName]}}var xW={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},k9={h:0,s:0,l:0},s8={h:0,s:0,l:0};function W6(J,Q,$){if($<0)$+=1;if($>1)$-=1;if($<0.16666666666666666)return J+(Q-J)*6*$;if($<0.5)return Q;if($<0.6666666666666666)return J+(Q-J)*6*(0.6666666666666666-$);return J}class m0{constructor(J,Q,$){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(J,Q,$)}set(J,Q,$){if(Q===void 0&&$===void 0){let W=J;if(W&&W.isColor)this.copy(W);else if(typeof W==="number")this.setHex(W);else if(typeof W==="string")this.setStyle(W)}else this.setRGB(J,Q,$);return this}setScalar(J){return this.r=J,this.g=J,this.b=J,this}setHex(J,Q="srgb"){return J=Math.floor(J),this.r=(J>>16&255)/255,this.g=(J>>8&255)/255,this.b=(J&255)/255,u0.colorSpaceToWorking(this,Q),this}setRGB(J,Q,$,W=u0.workingColorSpace){return this.r=J,this.g=Q,this.b=$,u0.colorSpaceToWorking(this,W),this}setHSL(J,Q,$,W=u0.workingColorSpace){if(J=cZ(J,1),Q=c0(Q,0,1),$=c0($,0,1),Q===0)this.r=this.g=this.b=$;else{let Z=$<=0.5?$*(1+Q):$+Q-$*Q,K=2*$-Z;this.r=W6(K,Z,J+0.3333333333333333),this.g=W6(K,Z,J),this.b=W6(K,Z,J-0.3333333333333333)}return u0.colorSpaceToWorking(this,W),this}setStyle(J,Q="srgb"){function $(Z){if(Z===void 0)return;if(parseFloat(Z)<1)S0("Color: Alpha component of "+J+" will be ignored.")}let W;if(W=/^(\w+)\(([^\)]*)\)/.exec(J)){let Z,K=W[1],H=W[2];switch(K){case"rgb":case"rgba":if(Z=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(Z[4]),this.setRGB(Math.min(255,parseInt(Z[1],10))/255,Math.min(255,parseInt(Z[2],10))/255,Math.min(255,parseInt(Z[3],10))/255,Q);if(Z=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(Z[4]),this.setRGB(Math.min(100,parseFloat(Z[1]))/100,Math.min(100,parseFloat(Z[2]))/100,Math.min(100,parseFloat(Z[3]))/100,Q);break;case"hsl":case"hsla":if(Z=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(Z[4]),this.setHSL(parseFloat(Z[1])/360,parseFloat(Z[2])/100,parseFloat(Z[3])/100,Q);break;default:S0("Color: Unknown color model "+J)}}else if(W=/^\#([A-Fa-f\d]+)$/.exec(J)){let Z=W[1],K=Z.length;if(K===3)return this.setRGB(parseInt(Z.charAt(0),16)/15,parseInt(Z.charAt(1),16)/15,parseInt(Z.charAt(2),16)/15,Q);else if(K===6)return this.setHex(parseInt(Z,16),Q);else S0("Color: Invalid hex color "+J)}else if(J&&J.length>0)return this.setColorName(J,Q);return this}setColorName(J,Q="srgb"){let $=xW[J.toLowerCase()];if($!==void 0)this.setHex($,Q);else S0("Color: Unknown color "+J);return this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(J){return this.r=J.r,this.g=J.g,this.b=J.b,this}copySRGBToLinear(J){return this.r=G9(J.r),this.g=G9(J.g),this.b=G9(J.b),this}copyLinearToSRGB(J){return this.r=Y8(J.r),this.g=Y8(J.g),this.b=Y8(J.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(J="srgb"){return u0.workingToColorSpace(AJ.copy(this),J),Math.round(c0(AJ.r*255,0,255))*65536+Math.round(c0(AJ.g*255,0,255))*256+Math.round(c0(AJ.b*255,0,255))}getHexString(J="srgb"){return("000000"+this.getHex(J).toString(16)).slice(-6)}getHSL(J,Q=u0.workingColorSpace){u0.workingToColorSpace(AJ.copy(this),Q);let{r:$,g:W,b:Z}=AJ,K=Math.max($,W,Z),H=Math.min($,W,Z),Y,X,U=(H+K)/2;if(H===K)Y=0,X=0;else{let F=K-H;switch(X=U<=0.5?F/(K+H):F/(2-K-H),K){case $:Y=(W-Z)/F+(W<Z?6:0);break;case W:Y=(Z-$)/F+2;break;case Z:Y=($-W)/F+4;break}Y/=6}return J.h=Y,J.s=X,J.l=U,J}getRGB(J,Q=u0.workingColorSpace){return u0.workingToColorSpace(AJ.copy(this),Q),J.r=AJ.r,J.g=AJ.g,J.b=AJ.b,J}getStyle(J="srgb"){u0.workingToColorSpace(AJ.copy(this),J);let{r:Q,g:$,b:W}=AJ;if(J!=="srgb")return`color(${J} ${Q.toFixed(3)} ${$.toFixed(3)} ${W.toFixed(3)})`;return`rgb(${Math.round(Q*255)},${Math.round($*255)},${Math.round(W*255)})`}offsetHSL(J,Q,$){return this.getHSL(k9),this.setHSL(k9.h+J,k9.s+Q,k9.l+$)}add(J){return this.r+=J.r,this.g+=J.g,this.b+=J.b,this}addColors(J,Q){return this.r=J.r+Q.r,this.g=J.g+Q.g,this.b=J.b+Q.b,this}addScalar(J){return this.r+=J,this.g+=J,this.b+=J,this}sub(J){return this.r=Math.max(0,this.r-J.r),this.g=Math.max(0,this.g-J.g),this.b=Math.max(0,this.b-J.b),this}multiply(J){return this.r*=J.r,this.g*=J.g,this.b*=J.b,this}multiplyScalar(J){return this.r*=J,this.g*=J,this.b*=J,this}lerp(J,Q){return this.r+=(J.r-this.r)*Q,this.g+=(J.g-this.g)*Q,this.b+=(J.b-this.b)*Q,this}lerpColors(J,Q,$){return this.r=J.r+(Q.r-J.r)*$,this.g=J.g+(Q.g-J.g)*$,this.b=J.b+(Q.b-J.b)*$,this}lerpHSL(J,Q){this.getHSL(k9),J.getHSL(s8);let $=r7(k9.h,s8.h,Q),W=r7(k9.s,s8.s,Q),Z=r7(k9.l,s8.l,Q);return this.setHSL($,W,Z),this}setFromVector3(J){return this.r=J.x,this.g=J.y,this.b=J.z,this}applyMatrix3(J){let Q=this.r,$=this.g,W=this.b,Z=J.elements;return this.r=Z[0]*Q+Z[3]*$+Z[6]*W,this.g=Z[1]*Q+Z[4]*$+Z[7]*W,this.b=Z[2]*Q+Z[5]*$+Z[8]*W,this}equals(J){return J.r===this.r&&J.g===this.g&&J.b===this.b}fromArray(J,Q=0){return this.r=J[Q],this.g=J[Q+1],this.b=J[Q+2],this}toArray(J=[],Q=0){return J[Q]=this.r,J[Q+1]=this.g,J[Q+2]=this.b,J}fromBufferAttribute(J,Q){return this.r=J.getX(Q),this.g=J.getY(Q),this.b=J.getZ(Q),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}var AJ=new m0;m0.NAMES=xW;class T7 extends PJ{constructor(){super();if(this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new z9,this.environmentIntensity=1,this.environmentRotation=new z9,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(J,Q){return super.copy(J,Q),this.background=J.background!==null?J.background.clone():null,this.environment=J.environment!==null?J.environment.clone():null,this.fog=J.fog!==null?J.fog.clone():null,this.backgroundBlurriness=J.backgroundBlurriness,this.backgroundIntensity=J.backgroundIntensity,this.backgroundRotation.copy(J.backgroundRotation),this.environmentIntensity=J.environmentIntensity,this.environmentRotation.copy(J.environmentRotation),this.overrideMaterial=J.overrideMaterial!==null?J.overrideMaterial.clone():null,this.matrixAutoUpdate=J.matrixAutoUpdate,this}toJSON(J){let Q=super.toJSON(J);if(this.fog!==null)Q.object.fog=this.fog.toJSON();return Q.object.backgroundBlurriness=this.backgroundBlurriness,Q.object.backgroundIntensity=this.backgroundIntensity,Q.object.backgroundRotation=this.backgroundRotation.toArray(),Q.object.environmentIntensity=this.environmentIntensity,Q.object.environmentRotation=this.environmentRotation.toArray(),Q}}var sJ=new x,H9=new x,Z6=new x,Y9=new x,r9=new x,t9=new x,L$=new x,K6=new x,H6=new x,Y6=new x,X6=new XJ,U6=new XJ,G6=new XJ;class gJ{constructor(J=new x,Q=new x,$=new x){this.a=J,this.b=Q,this.c=$}static getNormal(J,Q,$,W){W.subVectors($,Q),sJ.subVectors(J,Q),W.cross(sJ);let Z=W.lengthSq();if(Z>0)return W.multiplyScalar(1/Math.sqrt(Z));return W.set(0,0,0)}static getBarycoord(J,Q,$,W,Z){sJ.subVectors(W,Q),H9.subVectors($,Q),Z6.subVectors(J,Q);let K=sJ.dot(sJ),H=sJ.dot(H9),Y=sJ.dot(Z6),X=H9.dot(H9),U=H9.dot(Z6),F=K*X-H*H;if(F===0)return Z.set(0,0,0),null;let E=1/F,G=(X*Y-H*U)*E,q=(K*U-H*Y)*E;return Z.set(1-G-q,q,G)}static containsPoint(J,Q,$,W){if(this.getBarycoord(J,Q,$,W,Y9)===null)return!1;return Y9.x>=0&&Y9.y>=0&&Y9.x+Y9.y<=1}static getInterpolation(J,Q,$,W,Z,K,H,Y){if(this.getBarycoord(J,Q,$,W,Y9)===null){if(Y.x=0,Y.y=0,"z"in Y)Y.z=0;if("w"in Y)Y.w=0;return null}return Y.setScalar(0),Y.addScaledVector(Z,Y9.x),Y.addScaledVector(K,Y9.y),Y.addScaledVector(H,Y9.z),Y}static getInterpolatedAttribute(J,Q,$,W,Z,K){return X6.setScalar(0),U6.setScalar(0),G6.setScalar(0),X6.fromBufferAttribute(J,Q),U6.fromBufferAttribute(J,$),G6.fromBufferAttribute(J,W),K.setScalar(0),K.addScaledVector(X6,Z.x),K.addScaledVector(U6,Z.y),K.addScaledVector(G6,Z.z),K}static isFrontFacing(J,Q,$,W){return sJ.subVectors($,Q),H9.subVectors(J,Q),sJ.cross(H9).dot(W)<0}set(J,Q,$){return this.a.copy(J),this.b.copy(Q),this.c.copy($),this}setFromPointsAndIndices(J,Q,$,W){return this.a.copy(J[Q]),this.b.copy(J[$]),this.c.copy(J[W]),this}setFromAttributeAndIndices(J,Q,$,W){return this.a.fromBufferAttribute(J,Q),this.b.fromBufferAttribute(J,$),this.c.fromBufferAttribute(J,W),this}clone(){return new this.constructor().copy(this)}copy(J){return this.a.copy(J.a),this.b.copy(J.b),this.c.copy(J.c),this}getArea(){return sJ.subVectors(this.c,this.b),H9.subVectors(this.a,this.b),sJ.cross(H9).length()*0.5}getMidpoint(J){return J.addVectors(this.a,this.b).add(this.c).multiplyScalar(0.3333333333333333)}getNormal(J){return gJ.getNormal(this.a,this.b,this.c,J)}getPlane(J){return J.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(J,Q){return gJ.getBarycoord(J,this.a,this.b,this.c,Q)}getInterpolation(J,Q,$,W,Z){return gJ.getInterpolation(J,this.a,this.b,this.c,Q,$,W,Z)}containsPoint(J){return gJ.containsPoint(J,this.a,this.b,this.c)}isFrontFacing(J){return gJ.isFrontFacing(this.a,this.b,this.c,J)}intersectsBox(J){return J.intersectsTriangle(this)}closestPointToPoint(J,Q){let $=this.a,W=this.b,Z=this.c,K,H;r9.subVectors(W,$),t9.subVectors(Z,$),K6.subVectors(J,$);let Y=r9.dot(K6),X=t9.dot(K6);if(Y<=0&&X<=0)return Q.copy($);H6.subVectors(J,W);let U=r9.dot(H6),F=t9.dot(H6);if(U>=0&&F<=U)return Q.copy(W);let E=Y*F-U*X;if(E<=0&&Y>=0&&U<=0&&Y-U>0)return K=Y/(Y-U),Q.copy($).addScaledVector(r9,K);Y6.subVectors(J,Z);let G=r9.dot(Y6),q=t9.dot(Y6);if(q>=0&&G<=q)return Q.copy(Z);let k=G*X-Y*q;if(k<=0&&X>=0&&q<=0)return H=X/(X-q),Q.copy($).addScaledVector(t9,H);let z=U*q-G*F;if(z<=0&&F-U>=0&&G-q>=0)return L$.subVectors(Z,W),H=(F-U)/(F-U+(G-q)),Q.copy(W).addScaledVector(L$,H);let N=1/(z+k+E);return K=k*N,H=E*N,Q.copy($).addScaledVector(r9,K).addScaledVector(t9,H)}equals(J){return J.a.equals(this.a)&&J.b.equals(this.b)&&J.c.equals(this.c)}}class m9{constructor(J=new x(1/0,1/0,1/0),Q=new x(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=J,this.max=Q}set(J,Q){return this.min.copy(J),this.max.copy(Q),this}setFromArray(J){this.makeEmpty();for(let Q=0,$=J.length;Q<$;Q+=3)this.expandByPoint(iJ.fromArray(J,Q));return this}setFromBufferAttribute(J){this.makeEmpty();for(let Q=0,$=J.count;Q<$;Q++)this.expandByPoint(iJ.fromBufferAttribute(J,Q));return this}setFromPoints(J){this.makeEmpty();for(let Q=0,$=J.length;Q<$;Q++)this.expandByPoint(J[Q]);return this}setFromCenterAndSize(J,Q){let $=iJ.copy(Q).multiplyScalar(0.5);return this.min.copy(J).sub($),this.max.copy(J).add($),this}setFromObject(J,Q=!1){return this.makeEmpty(),this.expandByObject(J,Q)}clone(){return new this.constructor().copy(this)}copy(J){return this.min.copy(J.min),this.max.copy(J.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(J){return this.isEmpty()?J.set(0,0,0):J.addVectors(this.min,this.max).multiplyScalar(0.5)}getSize(J){return this.isEmpty()?J.set(0,0,0):J.subVectors(this.max,this.min)}expandByPoint(J){return this.min.min(J),this.max.max(J),this}expandByVector(J){return this.min.sub(J),this.max.add(J),this}expandByScalar(J){return this.min.addScalar(-J),this.max.addScalar(J),this}expandByObject(J,Q=!1){J.updateWorldMatrix(!1,!1);let $=J.geometry;if($!==void 0){let Z=$.getAttribute("position");if(Q===!0&&Z!==void 0&&J.isInstancedMesh!==!0&&J.isBatchedMesh!==!0)for(let K=0,H=Z.count;K<H;K++){if(J.isMesh===!0)J.getVertexPosition(K,iJ);else iJ.fromBufferAttribute(Z,K);iJ.applyMatrix4(J.matrixWorld),this.expandByPoint(iJ)}else{if(J.boundingBox!==void 0){if(J.boundingBox===null)J.computeBoundingBox();i8.copy(J.boundingBox)}else{if($.boundingBox===null)$.computeBoundingBox();i8.copy($.boundingBox)}i8.applyMatrix4(J.matrixWorld),this.union(i8)}}let W=J.children;for(let Z=0,K=W.length;Z<K;Z++)this.expandByObject(W[Z],Q);return this}containsPoint(J){return J.x>=this.min.x&&J.x<=this.max.x&&J.y>=this.min.y&&J.y<=this.max.y&&J.z>=this.min.z&&J.z<=this.max.z}containsBox(J){return this.min.x<=J.min.x&&J.max.x<=this.max.x&&this.min.y<=J.min.y&&J.max.y<=this.max.y&&this.min.z<=J.min.z&&J.max.z<=this.max.z}getParameter(J,Q){return Q.set((J.x-this.min.x)/(this.max.x-this.min.x),(J.y-this.min.y)/(this.max.y-this.min.y),(J.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(J){return J.max.x>=this.min.x&&J.min.x<=this.max.x&&J.max.y>=this.min.y&&J.min.y<=this.max.y&&J.max.z>=this.min.z&&J.min.z<=this.max.z}intersectsSphere(J){return this.clampPoint(J.center,iJ),iJ.distanceToSquared(J.center)<=J.radius*J.radius}intersectsPlane(J){let Q,$;if(J.normal.x>0)Q=J.normal.x*this.min.x,$=J.normal.x*this.max.x;else Q=J.normal.x*this.max.x,$=J.normal.x*this.min.x;if(J.normal.y>0)Q+=J.normal.y*this.min.y,$+=J.normal.y*this.max.y;else Q+=J.normal.y*this.max.y,$+=J.normal.y*this.min.y;if(J.normal.z>0)Q+=J.normal.z*this.min.z,$+=J.normal.z*this.max.z;else Q+=J.normal.z*this.max.z,$+=J.normal.z*this.min.z;return Q<=-J.constant&&$>=-J.constant}intersectsTriangle(J){if(this.isEmpty())return!1;this.getCenter(L8),o8.subVectors(this.max,L8),e9.subVectors(J.a,L8),J8.subVectors(J.b,L8),Q8.subVectors(J.c,L8),L9.subVectors(J8,e9),V9.subVectors(Q8,J8),y9.subVectors(e9,Q8);let Q=[0,-L9.z,L9.y,0,-V9.z,V9.y,0,-y9.z,y9.y,L9.z,0,-L9.x,V9.z,0,-V9.x,y9.z,0,-y9.x,-L9.y,L9.x,0,-V9.y,V9.x,0,-y9.y,y9.x,0];if(!N6(Q,e9,J8,Q8,o8))return!1;if(Q=[1,0,0,0,1,0,0,0,1],!N6(Q,e9,J8,Q8,o8))return!1;return a8.crossVectors(L9,V9),Q=[a8.x,a8.y,a8.z],N6(Q,e9,J8,Q8,o8)}clampPoint(J,Q){return Q.copy(J).clamp(this.min,this.max)}distanceToPoint(J){return this.clampPoint(J,iJ).distanceTo(J)}getBoundingSphere(J){if(this.isEmpty())J.makeEmpty();else this.getCenter(J.center),J.radius=this.getSize(iJ).length()*0.5;return J}intersect(J){if(this.min.max(J.min),this.max.min(J.max),this.isEmpty())this.makeEmpty();return this}union(J){return this.min.min(J.min),this.max.max(J.max),this}applyMatrix4(J){if(this.isEmpty())return this;return X9[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(J),X9[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(J),X9[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(J),X9[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(J),X9[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(J),X9[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(J),X9[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(J),X9[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(J),this.setFromPoints(X9),this}translate(J){return this.min.add(J),this.max.add(J),this}equals(J){return J.min.equals(this.min)&&J.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(J){return this.min.fromArray(J.min),this.max.fromArray(J.max),this}}var X9=[new x,new x,new x,new x,new x,new x,new x,new x],iJ=new x,i8=new m9,e9=new x,J8=new x,Q8=new x,L9=new x,V9=new x,y9=new x,L8=new x,o8=new x,a8=new x,v9=new x;function N6(J,Q,$,W,Z){for(let K=0,H=J.length-3;K<=H;K+=3){v9.fromArray(J,K);let Y=Z.x*Math.abs(v9.x)+Z.y*Math.abs(v9.y)+Z.z*Math.abs(v9.z),X=Q.dot(v9),U=$.dot(v9),F=W.dot(v9);if(Math.max(-Math.max(X,U,F),Math.min(X,U,F))>Y)return!1}return!0}var NJ=new x,r8=new a0,ZK=0;class fJ extends q9{constructor(J,Q,$=!1){super();if(Array.isArray(J))throw TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:ZK++}),this.name="",this.array=J,this.itemSize=Q,this.count=J!==void 0?J.length/Q:0,this.normalized=$,this.usage=35044,this.updateRanges=[],this.gpuType=1015,this.version=0,this._normalizationScale=J!==void 0?BQ(J):void 0}onUploadCallback(){}set needsUpdate(J){if(J===!0)this.version++}setUsage(J){return this.usage=J,this}addUpdateRange(J,Q){this.updateRanges.push({start:J,count:Q})}clearUpdateRanges(){this.updateRanges.length=0}copy(J){return this.name=J.name,this.array=new J.array.constructor(J.array),this.itemSize=J.itemSize,this.count=J.count,this.normalized=J.normalized,this.usage=J.usage,this.gpuType=J.gpuType,this._normalizationScale=J._normalizationScale,this}copyAt(J,Q,$){J*=this.itemSize,$*=Q.itemSize;for(let W=0,Z=this.itemSize;W<Z;W++)this.array[J+W]=Q.array[$+W];return this}copyArray(J){return this.array.set(J),this}applyMatrix3(J){if(this.itemSize===2)for(let Q=0,$=this.count;Q<$;Q++)r8.fromBufferAttribute(this,Q),r8.applyMatrix3(J),this.setXY(Q,r8.x,r8.y);else if(this.itemSize===3)for(let Q=0,$=this.count;Q<$;Q++)NJ.fromBufferAttribute(this,Q),NJ.applyMatrix3(J),this.setXYZ(Q,NJ.x,NJ.y,NJ.z);return this}applyMatrix4(J){for(let Q=0,$=this.count;Q<$;Q++)NJ.fromBufferAttribute(this,Q),NJ.applyMatrix4(J),this.setXYZ(Q,NJ.x,NJ.y,NJ.z);return this}applyNormalMatrix(J){for(let Q=0,$=this.count;Q<$;Q++)NJ.fromBufferAttribute(this,Q),NJ.applyNormalMatrix(J),this.setXYZ(Q,NJ.x,NJ.y,NJ.z);return this}transformDirection(J){for(let Q=0,$=this.count;Q<$;Q++)NJ.fromBufferAttribute(this,Q),NJ.transformDirection(J),this.setXYZ(Q,NJ.x,NJ.y,NJ.z);return this}set(J,Q=0){return this.array.set(J,Q),this}getComponent(J,Q){let $=this.array[J*this.itemSize+Q];if(this.normalized)$=this._denormalize($);return $}setComponent(J,Q,$){if(this.normalized)$=this._normalize($);return this.array[J*this.itemSize+Q]=$,this}getX(J){let Q=this.array[J*this.itemSize];if(this.normalized)Q=this._denormalize(Q);return Q}setX(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize]=Q,this}getY(J){let Q=this.array[J*this.itemSize+1];if(this.normalized)Q=this._denormalize(Q);return Q}setY(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+1]=Q,this}getZ(J){let Q=this.array[J*this.itemSize+2];if(this.normalized)Q=this._denormalize(Q);return Q}setZ(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+2]=Q,this}getW(J){let Q=this.array[J*this.itemSize+3];if(this.normalized)Q=this._denormalize(Q);return Q}setW(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+3]=Q,this}setXY(J,Q,$){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($);return this.array[J+0]=Q,this.array[J+1]=$,this}setXYZ(J,Q,$,W){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($),W=this._normalize(W);return this.array[J+0]=Q,this.array[J+1]=$,this.array[J+2]=W,this}setXYZW(J,Q,$,W,Z){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($),W=this._normalize(W),Z=this._normalize(Z);return this.array[J+0]=Q,this.array[J+1]=$,this.array[J+2]=W,this.array[J+3]=Z,this}onUpload(J){return this.onUploadCallback=J,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let J={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return J.name=this.name,J.usage=this.usage,J.gpuType=this.gpuType,J}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(J){let Q=this._normalizationScale;return Q!==void 0?Math.max(J/Q,-1):nZ(J,this.array)}_normalize(J){let Q=this._normalizationScale;return Q!==void 0?Math.round(J*Q):sZ(J,this.array)}}class S7 extends fJ{constructor(J,Q,$){super(new Uint16Array(J),Q,$)}}class j7 extends fJ{constructor(J,Q,$){super(new Uint32Array(J),Q,$)}}class hJ extends fJ{constructor(J,Q,$){super(new Float32Array(J),Q,$)}}var KK=new m9,V8=new x,E6=new x;class l9{constructor(J=new x,Q=-1){this.isSphere=!0,this.center=J,this.radius=Q}set(J,Q){return this.center.copy(J),this.radius=Q,this}setFromPoints(J,Q){let $=this.center;if(Q!==void 0)$.copy(Q);else KK.setFromPoints(J).getCenter($);let W=0;for(let Z=0,K=J.length;Z<K;Z++)W=Math.max(W,$.distanceToSquared(J[Z]));return this.radius=Math.sqrt(W),this}copy(J){return this.center.copy(J.center),this.radius=J.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(J){return J.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(J){return J.distanceTo(this.center)-this.radius}intersectsSphere(J){let Q=this.radius+J.radius;return J.center.distanceToSquared(this.center)<=Q*Q}intersectsBox(J){return J.intersectsSphere(this)}intersectsPlane(J){return Math.abs(J.distanceToPoint(this.center))<=this.radius}clampPoint(J,Q){let $=this.center.distanceToSquared(J);if(Q.copy(J),$>this.radius*this.radius)Q.sub(this.center).normalize(),Q.multiplyScalar(this.radius).add(this.center);return Q}getBoundingBox(J){if(this.isEmpty())return J.makeEmpty(),J;return J.set(this.center,this.center),J.expandByScalar(this.radius),J}applyMatrix4(J){return this.center.applyMatrix4(J),this.radius=this.radius*J.getMaxScaleOnAxis(),this}translate(J){return this.center.add(J),this}expandByPoint(J){if(this.isEmpty())return this.center.copy(J),this.radius=0,this;V8.subVectors(J,this.center);let Q=V8.lengthSq();if(Q>this.radius*this.radius){let $=Math.sqrt(Q),W=($-this.radius)*0.5;this.center.addScaledVector(V8,W/$),this.radius+=W}return this}union(J){if(J.isEmpty())return this;if(this.isEmpty())return this.copy(J),this;if(this.center.equals(J.center)===!0)this.radius=Math.max(this.radius,J.radius);else E6.subVectors(J.center,this.center).setLength(J.radius),this.expandByPoint(V8.copy(J.center).add(E6)),this.expandByPoint(V8.copy(J.center).sub(E6));return this}equals(J){return J.center.equals(this.center)&&J.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(J){return this.radius=J.radius,this.center.fromArray(J.center),this}}var HK=0,xJ=new KJ,q6=new PJ,$8=new x,vJ=new m9,B8=new m9,MJ=new x;class bJ extends q9{constructor(){super();this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:HK++}),this.uuid=S8(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(J){if(Array.isArray(J))this.index=new((dZ(J))?j7:S7)(J,1);else this.index=J;return this}setIndirect(J,Q=0){return this.indirect=J,this.indirectOffset=Q,this}getIndirect(){return this.indirect}getAttribute(J){return this.attributes[J]}setAttribute(J,Q){return this.attributes[J]=Q,this}deleteAttribute(J){return delete this.attributes[J],this}hasAttribute(J){return this.attributes[J]!==void 0}addGroup(J,Q,$=0){this.groups.push({start:J,count:Q,materialIndex:$})}clearGroups(){this.groups=[]}setDrawRange(J,Q){this.drawRange.start=J,this.drawRange.count=Q}applyMatrix4(J){let Q=this.attributes.position;if(Q!==void 0)Q.applyMatrix4(J),Q.needsUpdate=!0;let $=this.attributes.normal;if($!==void 0){let Z=new f0().getNormalMatrix(J);$.applyNormalMatrix(Z),$.needsUpdate=!0}let W=this.attributes.tangent;if(W!==void 0)W.transformDirection(J),W.needsUpdate=!0;if(this.boundingBox!==null)this.computeBoundingBox();if(this.boundingSphere!==null)this.computeBoundingSphere();return this._transformed=!0,this}applyQuaternion(J){return xJ.makeRotationFromQuaternion(J),this.applyMatrix4(xJ),this}rotateX(J){return xJ.makeRotationX(J),this.applyMatrix4(xJ),this}rotateY(J){return xJ.makeRotationY(J),this.applyMatrix4(xJ),this}rotateZ(J){return xJ.makeRotationZ(J),this.applyMatrix4(xJ),this}translate(J,Q,$){return xJ.makeTranslation(J,Q,$),this.applyMatrix4(xJ),this}scale(J,Q,$){return xJ.makeScale(J,Q,$),this.applyMatrix4(xJ),this}lookAt(J){return q6.lookAt(J),q6.updateMatrix(),this.applyMatrix4(q6.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter($8).negate(),this.translate($8.x,$8.y,$8.z),this}setFromPoints(J){let Q=this.getAttribute("position");if(Q===void 0){let $=[];for(let W=0,Z=J.length;W<Z;W++){let K=J[W];$.push(K.x,K.y,K.z||0)}this.setAttribute("position",new hJ($,3))}else{let $=Math.min(J.length,Q.count);for(let W=0;W<$;W++){let Z=J[W];Q.setXYZ(W,Z.x,Z.y,Z.z||0)}if(J.length>Q.count)S0("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.");Q.needsUpdate=!0}return this}computeBoundingBox(){if(this.boundingBox===null)this.boundingBox=new m9;let J=this.attributes.position,Q=this.morphAttributes.position;if(J&&J.isGLBufferAttribute){v0("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new x(-1/0,-1/0,-1/0),new x(1/0,1/0,1/0));return}if(J!==void 0){if(this.boundingBox.setFromBufferAttribute(J),Q)for(let $=0,W=Q.length;$<W;$++){let Z=Q[$];if(vJ.setFromBufferAttribute(Z),this.morphTargetsRelative)MJ.addVectors(this.boundingBox.min,vJ.min),this.boundingBox.expandByPoint(MJ),MJ.addVectors(this.boundingBox.max,vJ.max),this.boundingBox.expandByPoint(MJ);else this.boundingBox.expandByPoint(vJ.min),this.boundingBox.expandByPoint(vJ.max)}}else this.boundingBox.makeEmpty();if(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))v0('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){if(this.boundingSphere===null)this.boundingSphere=new l9;let J=this.attributes.position,Q=this.morphAttributes.position;if(J&&J.isGLBufferAttribute){v0("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new x,1/0);return}if(J){let $=this.boundingSphere.center;if(vJ.setFromBufferAttribute(J),Q)for(let Z=0,K=Q.length;Z<K;Z++){let H=Q[Z];if(B8.setFromBufferAttribute(H),this.morphTargetsRelative)MJ.addVectors(vJ.min,B8.min),vJ.expandByPoint(MJ),MJ.addVectors(vJ.max,B8.max),vJ.expandByPoint(MJ);else vJ.expandByPoint(B8.min),vJ.expandByPoint(B8.max)}vJ.getCenter($);let W=0;for(let Z=0,K=J.count;Z<K;Z++)MJ.fromBufferAttribute(J,Z),W=Math.max(W,$.distanceToSquared(MJ));if(Q)for(let Z=0,K=Q.length;Z<K;Z++){let H=Q[Z],Y=this.morphTargetsRelative;for(let X=0,U=H.count;X<U;X++){if(MJ.fromBufferAttribute(H,X),Y)$8.fromBufferAttribute(J,X),MJ.add($8);W=Math.max(W,$.distanceToSquared(MJ))}}if(this.boundingSphere.radius=Math.sqrt(W),isNaN(this.boundingSphere.radius))v0('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let J=this.index,Q=this.attributes;if(J===null||Q.position===void 0||Q.normal===void 0||Q.uv===void 0){v0("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let{position:$,normal:W,uv:Z}=Q,K=this.getAttribute("tangent");if(K===void 0||K.count!==$.count)K=new fJ(new Float32Array(4*$.count),4),this.setAttribute("tangent",K);let H=[],Y=[],X=new Uint8Array($.count);for(let L=0;L<$.count;L++)H[L]=new x,Y[L]=new x;let U=new x,F=new x,E=new x,G=new a0,q=new a0,k=new a0,z=new x,N=new x;function D(L,y,m){X[L]=X[y]=X[m]=1,U.fromBufferAttribute($,L),F.fromBufferAttribute($,y),E.fromBufferAttribute($,m),G.fromBufferAttribute(Z,L),q.fromBufferAttribute(Z,y),k.fromBufferAttribute(Z,m),F.sub(U),E.sub(U),q.sub(G),k.sub(G);let S=1/(q.x*k.y-k.x*q.y);if(!isFinite(S))return;z.copy(F).multiplyScalar(k.y).addScaledVector(E,-q.y).multiplyScalar(S),N.copy(E).multiplyScalar(q.x).addScaledVector(F,-k.x).multiplyScalar(S),H[L].add(z),H[y].add(z),H[m].add(z),Y[L].add(N),Y[y].add(N),Y[m].add(N)}let I=this.groups;if(I.length===0)I=[{start:0,count:J.count}];for(let L=0,y=I.length;L<y;++L){let m=I[L],S=m.start,p=m.count;for(let t=S,P=S+p;t<P;t+=3)D(J.getX(t+0),J.getX(t+1),J.getX(t+2))}let _=new x,B=new x,A=new x,T=new x;function O(L){A.fromBufferAttribute(W,L),T.copy(A);let y=H[L];_.copy(y),_.sub(A.multiplyScalar(A.dot(y))).normalize(),B.crossVectors(T,y);let S=B.dot(Y[L])<0?-1:1;K.setXYZW(L,_.x,_.y,_.z,S)}for(let L=0,y=$.count;L<y;++L)if(X[L])O(L);this._transformed=!0}computeVertexNormals(){let J=this.index,Q=this.getAttribute("position");if(Q!==void 0){let $=this.getAttribute("normal");if($===void 0||$.count!==Q.count)$=new fJ(new Float32Array(Q.count*3),3),this.setAttribute("normal",$);else for(let E=0,G=$.count;E<G;E++)$.setXYZ(E,0,0,0);let W=new x,Z=new x,K=new x,H=new x,Y=new x,X=new x,U=new x,F=new x;if(J)for(let E=0,G=J.count;E<G;E+=3){let q=J.getX(E+0),k=J.getX(E+1),z=J.getX(E+2);W.fromBufferAttribute(Q,q),Z.fromBufferAttribute(Q,k),K.fromBufferAttribute(Q,z),U.subVectors(K,Z),F.subVectors(W,Z),U.cross(F),H.fromBufferAttribute($,q),Y.fromBufferAttribute($,k),X.fromBufferAttribute($,z),H.add(U),Y.add(U),X.add(U),$.setXYZ(q,H.x,H.y,H.z),$.setXYZ(k,Y.x,Y.y,Y.z),$.setXYZ(z,X.x,X.y,X.z)}else for(let E=0,G=Q.count;E<G;E+=3)W.fromBufferAttribute(Q,E+0),Z.fromBufferAttribute(Q,E+1),K.fromBufferAttribute(Q,E+2),U.subVectors(K,Z),F.subVectors(W,Z),U.cross(F),$.setXYZ(E+0,U.x,U.y,U.z),$.setXYZ(E+1,U.x,U.y,U.z),$.setXYZ(E+2,U.x,U.y,U.z);this.normalizeNormals(),$.needsUpdate=!0}}normalizeNormals(){let J=this.attributes.normal;for(let Q=0,$=J.count;Q<$;Q++)MJ.fromBufferAttribute(J,Q),MJ.normalize(),J.setXYZ(Q,MJ.x,MJ.y,MJ.z)}toNonIndexed(){function J(H,Y){let{array:X,itemSize:U,normalized:F}=H,E=new X.constructor(Y.length*U),G=0,q=0;for(let k=0,z=Y.length;k<z;k++){if(H.isInterleavedBufferAttribute)G=Y[k]*H.data.stride+H.offset;else G=Y[k]*U;for(let N=0;N<U;N++)E[q++]=X[G++]}return new fJ(E,U,F)}if(this.index===null)return S0("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let Q=new bJ,$=this.index.array,W=this.attributes;for(let H in W){let Y=W[H],X=J(Y,$);Q.setAttribute(H,X)}let Z=this.morphAttributes;for(let H in Z){let Y=[],X=Z[H];for(let U=0,F=X.length;U<F;U++){let E=X[U],G=J(E,$);Y.push(G)}Q.morphAttributes[H]=Y}Q.morphTargetsRelative=this.morphTargetsRelative;let K=this.groups;for(let H=0,Y=K.length;H<Y;H++){let X=K[H];Q.addGroup(X.start,X.count,X.materialIndex)}return Q}toJSON(){let J={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(J.uuid=this.uuid,J.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,J.name=this.name,Object.keys(this.userData).length>0)J.userData=this.userData;if(this.parameters!==void 0&&this._transformed!==!0){let Y=this.parameters;for(let X in Y)if(Y[X]!==void 0)J[X]=Y[X];return J}J.data={attributes:{}};let Q=this.index;if(Q!==null)J.data.index={type:Q.array.constructor.name,array:Array.prototype.slice.call(Q.array)};let $=this.attributes;for(let Y in $){let X=$[Y];J.data.attributes[Y]=X.toJSON(J.data)}let W={},Z=!1;for(let Y in this.morphAttributes){let X=this.morphAttributes[Y],U=[];for(let F=0,E=X.length;F<E;F++){let G=X[F];U.push(G.toJSON(J.data))}if(U.length>0)W[Y]=U,Z=!0}if(Z)J.data.morphAttributes=W,J.data.morphTargetsRelative=this.morphTargetsRelative;let K=this.groups;if(K.length>0)J.data.groups=JSON.parse(JSON.stringify(K));let H=this.boundingSphere;if(H!==null)J.data.boundingSphere=H.toJSON();return J}clone(){return new this.constructor().copy(this)}copy(J){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let Q={};this.name=J.name;let $=J.index;if($!==null)this.setIndex($.clone());let W=J.attributes;for(let X in W){let U=W[X];this.setAttribute(X,U.clone(Q))}let Z=J.morphAttributes;for(let X in Z){let U=[],F=Z[X];for(let E=0,G=F.length;E<G;E++)U.push(F[E].clone(Q));this.morphAttributes[X]=U}this.morphTargetsRelative=J.morphTargetsRelative;let K=J.groups;for(let X=0,U=K.length;X<U;X++){let F=K[X];this.addGroup(F.start,F.count,F.materialIndex)}let H=J.boundingBox;if(H!==null)this.boundingBox=H.clone();let Y=J.boundingSphere;if(Y!==null)this.boundingSphere=Y.clone();return this.drawRange.start=J.drawRange.start,this.drawRange.count=J.drawRange.count,this.userData=J.userData,this._transformed=J._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}var F6=new x,YK=new x,XK=new f0;class rJ{constructor(J=new x(1,0,0),Q=0){this.isPlane=!0,this.normal=J,this.constant=Q}set(J,Q){return this.normal.copy(J),this.constant=Q,this}setComponents(J,Q,$,W){return this.normal.set(J,Q,$),this.constant=W,this}setFromNormalAndCoplanarPoint(J,Q){return this.normal.copy(J),this.constant=-Q.dot(this.normal),this}setFromCoplanarPoints(J,Q,$){let W=F6.subVectors($,Q).cross(YK.subVectors(J,Q)).normalize();return this.setFromNormalAndCoplanarPoint(W,J),this}copy(J){return this.normal.copy(J.normal),this.constant=J.constant,this}normalize(){let J=1/this.normal.length();return this.normal.multiplyScalar(J),this.constant*=J,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(J){return this.normal.dot(J)+this.constant}distanceToSphere(J){return this.distanceToPoint(J.center)-J.radius}projectPoint(J,Q){return Q.copy(J).addScaledVector(this.normal,-this.distanceToPoint(J))}intersectLine(J,Q,$=!0){let W=J.delta(F6),Z=this.normal.dot(W);if(Z===0){if(this.distanceToPoint(J.start)===0)return Q.copy(J.start);return null}let K=-(J.start.dot(this.normal)+this.constant)/Z;if($===!0&&(K<0||K>1))return null;return Q.copy(J.start).addScaledVector(W,K)}intersectsLine(J){let Q=this.distanceToPoint(J.start),$=this.distanceToPoint(J.end);return Q<0&&$>0||$<0&&Q>0}intersectsBox(J){return J.intersectsPlane(this)}intersectsSphere(J){return J.intersectsPlane(this)}coplanarPoint(J){return J.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(J,Q){let $=Q||XK.getNormalMatrix(J),W=this.coplanarPoint(F6).applyMatrix4(J),Z=this.normal.applyMatrix3($).normalize();return this.constant=-W.dot(Z),this}translate(J){return this.constant-=J.dot(this.normal),this}equals(J){return J.normal.equals(this.normal)&&J.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(J){return this.normal.fromArray(J.normal),this.constant=J.constant,this}}var UK=0;class C9 extends q9{constructor(){super();this.isMaterial=!0,Object.defineProperty(this,"id",{value:UK++}),this.uuid=S8(),this.name="",this.type="Material",this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new m0(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=7680,this.stencilZFail=7680,this.stencilZPass=7680,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(J){if(this._alphaTest>0!==J>0)this.version++;this._alphaTest=J}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(J){if(J===void 0)return;for(let Q in J){let $=J[Q];if($===void 0){S0(`Material: parameter '${Q}' has value of undefined.`);continue}let W=this[Q];if(W===void 0){S0(`Material: '${Q}' is not a property of THREE.${this.type}.`);continue}if(W&&W.isColor)W.set($);else if(W&&W.isVector2&&($&&$.isVector2)||W&&W.isEuler&&($&&$.isEuler)||W&&W.isVector3&&($&&$.isVector3))W.copy($);else this[Q]=$}}toJSON(J){let Q=J===void 0||typeof J==="string";if(Q)J={textures:{},images:{}};let $={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};if($.uuid=this.uuid,$.type=this.type,$.blending=this.blending,$.side=this.side,$.shadowSide=this.shadowSide,$.vertexColors=this.vertexColors,$.opacity=this.opacity,$.transparent=this.transparent,$.blendSrc=this.blendSrc,$.blendDst=this.blendDst,$.blendEquation=this.blendEquation,$.blendSrcAlpha=this.blendSrcAlpha,$.blendDstAlpha=this.blendDstAlpha,$.blendEquationAlpha=this.blendEquationAlpha,$.blendColor=this.blendColor.getHex(),$.blendAlpha=this.blendAlpha,$.depthFunc=this.depthFunc,$.depthTest=this.depthTest,$.depthWrite=this.depthWrite,$.colorWrite=this.colorWrite,$.clipIntersection=this.clipIntersection,$.clipShadows=this.clipShadows,$.stencilWriteMask=this.stencilWriteMask,$.stencilFunc=this.stencilFunc,$.stencilRef=this.stencilRef,$.stencilFuncMask=this.stencilFuncMask,$.stencilFail=this.stencilFail,$.stencilZFail=this.stencilZFail,$.stencilZPass=this.stencilZPass,$.stencilWrite=this.stencilWrite,$.polygonOffset=this.polygonOffset,$.polygonOffsetFactor=this.polygonOffsetFactor,$.polygonOffsetUnits=this.polygonOffsetUnits,$.dithering=this.dithering,$.alphaTest=this.alphaTest,$.alphaHash=this.alphaHash,$.alphaToCoverage=this.alphaToCoverage,$.premultipliedAlpha=this.premultipliedAlpha,$.forceSinglePass=this.forceSinglePass,$.allowOverride=this.allowOverride,$.visible=this.visible,$.toneMapped=this.toneMapped,$.name=this.name,this.color&&this.color.isColor)$.color=this.color.getHex();if(this.roughness!==void 0)$.roughness=this.roughness;if(this.metalness!==void 0)$.metalness=this.metalness;if(this.sheen!==void 0)$.sheen=this.sheen;if(this.sheenColor&&this.sheenColor.isColor)$.sheenColor=this.sheenColor.getHex();if(this.sheenRoughness!==void 0)$.sheenRoughness=this.sheenRoughness;if(this.emissive&&this.emissive.isColor)$.emissive=this.emissive.getHex();if(this.emissiveIntensity!==void 0)$.emissiveIntensity=this.emissiveIntensity;if(this.specular&&this.specular.isColor)$.specular=this.specular.getHex();if(this.specularIntensity!==void 0)$.specularIntensity=this.specularIntensity;if(this.specularColor&&this.specularColor.isColor)$.specularColor=this.specularColor.getHex();if(this.shininess!==void 0)$.shininess=this.shininess;if(this.clearcoat!==void 0)$.clearcoat=this.clearcoat;if(this.clearcoatRoughness!==void 0)$.clearcoatRoughness=this.clearcoatRoughness;if(this.diffuseRoughness!==void 0)$.diffuseRoughness=this.diffuseRoughness;if(this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture)$.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(J).uuid;if(this.clearcoatMap&&this.clearcoatMap.isTexture)$.clearcoatMap=this.clearcoatMap.toJSON(J).uuid;if(this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture)$.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(J).uuid;if(this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture)$.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(J).uuid,$.clearcoatNormalScale=this.clearcoatNormalScale.toArray();if(this.sheenColorMap&&this.sheenColorMap.isTexture)$.sheenColorMap=this.sheenColorMap.toJSON(J).uuid;if(this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture)$.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(J).uuid;if(this.dispersion!==void 0)$.dispersion=this.dispersion;if(this.retroreflectivity!==void 0)$.retroreflectivity=this.retroreflectivity;if(this.iridescence!==void 0)$.iridescence=this.iridescence;if(this.iridescenceIOR!==void 0)$.iridescenceIOR=this.iridescenceIOR;if(this.iridescenceThicknessMinimum!==void 0)$.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum;if(this.iridescenceThicknessMaximum!==void 0)$.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum;if(this.iridescenceMap&&this.iridescenceMap.isTexture)$.iridescenceMap=this.iridescenceMap.toJSON(J).uuid;if(this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture)$.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(J).uuid;if(this.anisotropy!==void 0)$.anisotropy=this.anisotropy;if(this.anisotropyRotation!==void 0)$.anisotropyRotation=this.anisotropyRotation;if(this.anisotropyMap&&this.anisotropyMap.isTexture)$.anisotropyMap=this.anisotropyMap.toJSON(J).uuid;if(this.map&&this.map.isTexture)$.map=this.map.toJSON(J).uuid;if(this.matcap&&this.matcap.isTexture)$.matcap=this.matcap.toJSON(J).uuid;if(this.alphaMap&&this.alphaMap.isTexture)$.alphaMap=this.alphaMap.toJSON(J).uuid;if(this.lightMap&&this.lightMap.isTexture)$.lightMap=this.lightMap.toJSON(J).uuid,$.lightMapIntensity=this.lightMapIntensity;if(this.aoMap&&this.aoMap.isTexture)$.aoMap=this.aoMap.toJSON(J).uuid,$.aoMapIntensity=this.aoMapIntensity;if(this.bumpMap&&this.bumpMap.isTexture)$.bumpMap=this.bumpMap.toJSON(J).uuid,$.bumpScale=this.bumpScale;if(this.normalMap&&this.normalMap.isTexture)$.normalMap=this.normalMap.toJSON(J).uuid,$.normalMapType=this.normalMapType,$.normalScale=this.normalScale.toArray();if(this.displacementMap&&this.displacementMap.isTexture)$.displacementMap=this.displacementMap.toJSON(J).uuid,$.displacementScale=this.displacementScale,$.displacementBias=this.displacementBias;if(this.roughnessMap&&this.roughnessMap.isTexture)$.roughnessMap=this.roughnessMap.toJSON(J).uuid;if(this.metalnessMap&&this.metalnessMap.isTexture)$.metalnessMap=this.metalnessMap.toJSON(J).uuid;if(this.emissiveMap&&this.emissiveMap.isTexture)$.emissiveMap=this.emissiveMap.toJSON(J).uuid;if(this.specularMap&&this.specularMap.isTexture)$.specularMap=this.specularMap.toJSON(J).uuid;if(this.specularIntensityMap&&this.specularIntensityMap.isTexture)$.specularIntensityMap=this.specularIntensityMap.toJSON(J).uuid;if(this.specularColorMap&&this.specularColorMap.isTexture)$.specularColorMap=this.specularColorMap.toJSON(J).uuid;if(this.envMap&&this.envMap.isTexture){if($.envMap=this.envMap.toJSON(J).uuid,this.combine!==void 0)$.combine=this.combine}if(this.envMapRotation!==void 0)$.envMapRotation=this.envMapRotation.toArray();if(this.envMapIntensity!==void 0)$.envMapIntensity=this.envMapIntensity;if(this.reflectivity!==void 0)$.reflectivity=this.reflectivity;if(this.refractionRatio!==void 0)$.refractionRatio=this.refractionRatio;if(this.gradientMap&&this.gradientMap.isTexture)$.gradientMap=this.gradientMap.toJSON(J).uuid;if(this.transmission!==void 0)$.transmission=this.transmission;if(this.transmissionMap&&this.transmissionMap.isTexture)$.transmissionMap=this.transmissionMap.toJSON(J).uuid;if(this.thickness!==void 0)$.thickness=this.thickness;if(this.thicknessMap&&this.thicknessMap.isTexture)$.thicknessMap=this.thicknessMap.toJSON(J).uuid;if(this.attenuationDistance!==void 0)$.attenuationDistance=this.attenuationDistance;if(this.attenuationColor!==void 0)$.attenuationColor=this.attenuationColor.getHex();if(this.size!==void 0)$.size=this.size;if(this.sizeAttenuation!==void 0)$.sizeAttenuation=this.sizeAttenuation;if(Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0)$.clippingPlanes=this.clippingPlanes.map((Z)=>Z.toJSON());if(this.rotation!==void 0)$.rotation=this.rotation;if(this.depthPacking!==void 0)$.depthPacking=this.depthPacking;if(this.linewidth!==void 0)$.linewidth=this.linewidth;if(this.linecap!==void 0)$.linecap=this.linecap;if(this.linejoin!==void 0)$.linejoin=this.linejoin;if(this.dashSize!==void 0)$.dashSize=this.dashSize;if(this.gapSize!==void 0)$.gapSize=this.gapSize;if(this.scale!==void 0)$.scale=this.scale;if(this.wireframe!==void 0)$.wireframe=this.wireframe;if(this.wireframeLinewidth!==void 0)$.wireframeLinewidth=this.wireframeLinewidth;if(this.wireframeLinecap!==void 0)$.wireframeLinecap=this.wireframeLinecap;if(this.wireframeLinejoin!==void 0)$.wireframeLinejoin=this.wireframeLinejoin;if(this.flatShading!==void 0)$.flatShading=this.flatShading;if(this.fog!==void 0)$.fog=this.fog;if(Object.keys(this.userData).length>0)$.userData=this.userData;function W(Z){let K=[];for(let H in Z){let Y=Z[H];delete Y.metadata,K.push(Y)}return K}if(Q){let Z=W(J.textures),K=W(J.images);if(Z.length>0)$.textures=Z;if(K.length>0)$.images=K}return $}fromJSON(J,Q){if(J.uuid!==void 0)this.uuid=J.uuid;if(J.name!==void 0)this.name=J.name;if(J.color!==void 0&&this.color!==void 0)this.color.setHex(J.color);if(J.roughness!==void 0)this.roughness=J.roughness;if(J.metalness!==void 0)this.metalness=J.metalness;if(J.sheen!==void 0)this.sheen=J.sheen;if(J.sheenColor!==void 0)this.sheenColor=new m0().setHex(J.sheenColor);if(J.sheenRoughness!==void 0)this.sheenRoughness=J.sheenRoughness;if(J.emissive!==void 0&&this.emissive!==void 0)this.emissive.setHex(J.emissive);if(J.specular!==void 0&&this.specular!==void 0)this.specular.setHex(J.specular);if(J.specularIntensity!==void 0)this.specularIntensity=J.specularIntensity;if(J.specularColor!==void 0&&this.specularColor!==void 0)this.specularColor.setHex(J.specularColor);if(J.shininess!==void 0)this.shininess=J.shininess;if(J.clearcoat!==void 0)this.clearcoat=J.clearcoat;if(J.clearcoatRoughness!==void 0)this.clearcoatRoughness=J.clearcoatRoughness;if(J.diffuseRoughness!==void 0)this.diffuseRoughness=J.diffuseRoughness;if(J.dispersion!==void 0)this.dispersion=J.dispersion;if(J.retroreflectivity!==void 0)this.retroreflectivity=J.retroreflectivity;if(J.iridescence!==void 0)this.iridescence=J.iridescence;if(J.iridescenceIOR!==void 0)this.iridescenceIOR=J.iridescenceIOR;if(J.iridescenceThicknessMinimum!==void 0)this.iridescenceThicknessMinimum=J.iridescenceThicknessMinimum;if(J.iridescenceThicknessMaximum!==void 0)this.iridescenceThicknessMaximum=J.iridescenceThicknessMaximum;if(J.iridescenceThicknessRange!==void 0)this.iridescenceThicknessMinimum=J.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=J.iridescenceThicknessRange[1];if(J.transmission!==void 0)this.transmission=J.transmission;if(J.thickness!==void 0)this.thickness=J.thickness;if(J.attenuationDistance!==void 0)this.attenuationDistance=J.attenuationDistance;if(J.attenuationColor!==void 0&&this.attenuationColor!==void 0)this.attenuationColor.setHex(J.attenuationColor);if(J.anisotropy!==void 0)this.anisotropy=J.anisotropy;if(J.anisotropyRotation!==void 0)this.anisotropyRotation=J.anisotropyRotation;if(J.fog!==void 0)this.fog=J.fog;if(J.flatShading!==void 0)this.flatShading=J.flatShading;if(J.blending!==void 0)this.blending=J.blending;if(J.combine!==void 0)this.combine=J.combine;if(J.side!==void 0)this.side=J.side;if(J.shadowSide!==void 0)this.shadowSide=J.shadowSide;if(J.opacity!==void 0)this.opacity=J.opacity;if(J.transparent!==void 0)this.transparent=J.transparent;if(J.alphaTest!==void 0)this.alphaTest=J.alphaTest;if(J.alphaHash!==void 0)this.alphaHash=J.alphaHash;if(J.depthFunc!==void 0)this.depthFunc=J.depthFunc;if(J.depthTest!==void 0)this.depthTest=J.depthTest;if(J.depthWrite!==void 0)this.depthWrite=J.depthWrite;if(J.colorWrite!==void 0)this.colorWrite=J.colorWrite;if(J.clippingPlanes!==void 0)this.clippingPlanes=J.clippingPlanes.map(($)=>new rJ().fromJSON($));if(J.clipIntersection!==void 0)this.clipIntersection=J.clipIntersection;if(J.clipShadows!==void 0)this.clipShadows=J.clipShadows;if(J.depthPacking!==void 0)this.depthPacking=J.depthPacking;if(J.blendSrc!==void 0)this.blendSrc=J.blendSrc;if(J.blendDst!==void 0)this.blendDst=J.blendDst;if(J.blendEquation!==void 0)this.blendEquation=J.blendEquation;if(J.blendSrcAlpha!==void 0)this.blendSrcAlpha=J.blendSrcAlpha;if(J.blendDstAlpha!==void 0)this.blendDstAlpha=J.blendDstAlpha;if(J.blendEquationAlpha!==void 0)this.blendEquationAlpha=J.blendEquationAlpha;if(J.blendColor!==void 0&&this.blendColor!==void 0)this.blendColor.setHex(J.blendColor);if(J.blendAlpha!==void 0)this.blendAlpha=J.blendAlpha;if(J.stencilWriteMask!==void 0)this.stencilWriteMask=J.stencilWriteMask;if(J.stencilFunc!==void 0)this.stencilFunc=J.stencilFunc;if(J.stencilRef!==void 0)this.stencilRef=J.stencilRef;if(J.stencilFuncMask!==void 0)this.stencilFuncMask=J.stencilFuncMask;if(J.stencilFail!==void 0)this.stencilFail=J.stencilFail;if(J.stencilZFail!==void 0)this.stencilZFail=J.stencilZFail;if(J.stencilZPass!==void 0)this.stencilZPass=J.stencilZPass;if(J.stencilWrite!==void 0)this.stencilWrite=J.stencilWrite;if(J.wireframe!==void 0)this.wireframe=J.wireframe;if(J.wireframeLinewidth!==void 0)this.wireframeLinewidth=J.wireframeLinewidth;if(J.wireframeLinecap!==void 0)this.wireframeLinecap=J.wireframeLinecap;if(J.wireframeLinejoin!==void 0)this.wireframeLinejoin=J.wireframeLinejoin;if(J.rotation!==void 0)this.rotation=J.rotation;if(J.linewidth!==void 0)this.linewidth=J.linewidth;if(J.linecap!==void 0)this.linecap=J.linecap;if(J.linejoin!==void 0)this.linejoin=J.linejoin;if(J.dashSize!==void 0)this.dashSize=J.dashSize;if(J.gapSize!==void 0)this.gapSize=J.gapSize;if(J.scale!==void 0)this.scale=J.scale;if(J.polygonOffset!==void 0)this.polygonOffset=J.polygonOffset;if(J.polygonOffsetFactor!==void 0)this.polygonOffsetFactor=J.polygonOffsetFactor;if(J.polygonOffsetUnits!==void 0)this.polygonOffsetUnits=J.polygonOffsetUnits;if(J.dithering!==void 0)this.dithering=J.dithering;if(J.alphaToCoverage!==void 0)this.alphaToCoverage=J.alphaToCoverage;if(J.premultipliedAlpha!==void 0)this.premultipliedAlpha=J.premultipliedAlpha;if(J.forceSinglePass!==void 0)this.forceSinglePass=J.forceSinglePass;if(J.allowOverride!==void 0)this.allowOverride=J.allowOverride;if(J.visible!==void 0)this.visible=J.visible;if(J.toneMapped!==void 0)this.toneMapped=J.toneMapped;if(J.userData!==void 0)this.userData=J.userData;if(J.vertexColors!==void 0)if(typeof J.vertexColors==="number")this.vertexColors=J.vertexColors>0;else this.vertexColors=J.vertexColors;if(J.size!==void 0)this.size=J.size;if(J.sizeAttenuation!==void 0)this.sizeAttenuation=J.sizeAttenuation;if(J.map!==void 0)this.map=Q[J.map]||null;if(J.matcap!==void 0)this.matcap=Q[J.matcap]||null;if(J.alphaMap!==void 0)this.alphaMap=Q[J.alphaMap]||null;if(J.bumpMap!==void 0)this.bumpMap=Q[J.bumpMap]||null;if(J.bumpScale!==void 0)this.bumpScale=J.bumpScale;if(J.normalMap!==void 0)this.normalMap=Q[J.normalMap]||null;if(J.normalMapType!==void 0)this.normalMapType=J.normalMapType;if(J.normalScale!==void 0){let $=J.normalScale;if(Array.isArray($)===!1)$=[$,$];this.normalScale=new a0().fromArray($)}if(J.displacementMap!==void 0)this.displacementMap=Q[J.displacementMap]||null;if(J.displacementScale!==void 0)this.displacementScale=J.displacementScale;if(J.displacementBias!==void 0)this.displacementBias=J.displacementBias;if(J.roughnessMap!==void 0)this.roughnessMap=Q[J.roughnessMap]||null;if(J.metalnessMap!==void 0)this.metalnessMap=Q[J.metalnessMap]||null;if(J.emissiveMap!==void 0)this.emissiveMap=Q[J.emissiveMap]||null;if(J.emissiveIntensity!==void 0)this.emissiveIntensity=J.emissiveIntensity;if(J.specularMap!==void 0)this.specularMap=Q[J.specularMap]||null;if(J.specularIntensityMap!==void 0)this.specularIntensityMap=Q[J.specularIntensityMap]||null;if(J.specularColorMap!==void 0)this.specularColorMap=Q[J.specularColorMap]||null;if(J.envMap!==void 0)this.envMap=Q[J.envMap]||null;if(J.envMapRotation!==void 0)this.envMapRotation.fromArray(J.envMapRotation);if(J.envMapIntensity!==void 0)this.envMapIntensity=J.envMapIntensity;if(J.reflectivity!==void 0)this.reflectivity=J.reflectivity;if(J.refractionRatio!==void 0)this.refractionRatio=J.refractionRatio;if(J.lightMap!==void 0)this.lightMap=Q[J.lightMap]||null;if(J.lightMapIntensity!==void 0)this.lightMapIntensity=J.lightMapIntensity;if(J.aoMap!==void 0)this.aoMap=Q[J.aoMap]||null;if(J.aoMapIntensity!==void 0)this.aoMapIntensity=J.aoMapIntensity;if(J.gradientMap!==void 0)this.gradientMap=Q[J.gradientMap]||null;if(J.clearcoatMap!==void 0)this.clearcoatMap=Q[J.clearcoatMap]||null;if(J.clearcoatRoughnessMap!==void 0)this.clearcoatRoughnessMap=Q[J.clearcoatRoughnessMap]||null;if(J.clearcoatNormalMap!==void 0)this.clearcoatNormalMap=Q[J.clearcoatNormalMap]||null;if(J.clearcoatNormalScale!==void 0)this.clearcoatNormalScale=new a0().fromArray(J.clearcoatNormalScale);if(J.diffuseRoughnessMap!==void 0)this.diffuseRoughnessMap=Q[J.diffuseRoughnessMap]||null;if(J.iridescenceMap!==void 0)this.iridescenceMap=Q[J.iridescenceMap]||null;if(J.iridescenceThicknessMap!==void 0)this.iridescenceThicknessMap=Q[J.iridescenceThicknessMap]||null;if(J.transmissionMap!==void 0)this.transmissionMap=Q[J.transmissionMap]||null;if(J.thicknessMap!==void 0)this.thicknessMap=Q[J.thicknessMap]||null;if(J.anisotropyMap!==void 0)this.anisotropyMap=Q[J.anisotropyMap]||null;if(J.sheenColorMap!==void 0)this.sheenColorMap=Q[J.sheenColorMap]||null;if(J.sheenRoughnessMap!==void 0)this.sheenRoughnessMap=Q[J.sheenRoughnessMap]||null;return this}clone(){return new this.constructor().copy(this)}copy(J){this.name=J.name,this.blending=J.blending,this.side=J.side,this.vertexColors=J.vertexColors,this.opacity=J.opacity,this.transparent=J.transparent,this.blendSrc=J.blendSrc,this.blendDst=J.blendDst,this.blendEquation=J.blendEquation,this.blendSrcAlpha=J.blendSrcAlpha,this.blendDstAlpha=J.blendDstAlpha,this.blendEquationAlpha=J.blendEquationAlpha,this.blendColor.copy(J.blendColor),this.blendAlpha=J.blendAlpha,this.depthFunc=J.depthFunc,this.depthTest=J.depthTest,this.depthWrite=J.depthWrite,this.stencilWriteMask=J.stencilWriteMask,this.stencilFunc=J.stencilFunc,this.stencilRef=J.stencilRef,this.stencilFuncMask=J.stencilFuncMask,this.stencilFail=J.stencilFail,this.stencilZFail=J.stencilZFail,this.stencilZPass=J.stencilZPass,this.stencilWrite=J.stencilWrite;let Q=J.clippingPlanes,$=null;if(Q!==null){let W=Q.length;$=Array(W);for(let Z=0;Z!==W;++Z)$[Z]=Q[Z].clone()}return this.clippingPlanes=$,this.clipIntersection=J.clipIntersection,this.clipShadows=J.clipShadows,this.shadowSide=J.shadowSide,this.colorWrite=J.colorWrite,this.precision=J.precision,this.polygonOffset=J.polygonOffset,this.polygonOffsetFactor=J.polygonOffsetFactor,this.polygonOffsetUnits=J.polygonOffsetUnits,this.dithering=J.dithering,this.alphaTest=J.alphaTest,this.alphaHash=J.alphaHash,this.alphaToCoverage=J.alphaToCoverage,this.premultipliedAlpha=J.premultipliedAlpha,this.forceSinglePass=J.forceSinglePass,this.allowOverride=J.allowOverride,this.visible=J.visible,this.toneMapped=J.toneMapped,this.userData=JSON.parse(JSON.stringify(J.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(J){if(J===!0)this.version++}}var U9=new x,D6=new x,t8=new x,e8=new x;class v8{constructor(J=new x,Q=new x(0,0,-1)){this.origin=J,this.direction=Q}set(J,Q){return this.origin.copy(J),this.direction.copy(Q),this}copy(J){return this.origin.copy(J.origin),this.direction.copy(J.direction),this}at(J,Q){return Q.copy(this.origin).addScaledVector(this.direction,J)}lookAt(J){return this.direction.copy(J).sub(this.origin).normalize(),this}recast(J){return this.origin.copy(this.at(J,U9)),this}closestPointToPoint(J,Q){Q.subVectors(J,this.origin);let $=Q.dot(this.direction);if($<0)return Q.copy(this.origin);return Q.copy(this.origin).addScaledVector(this.direction,$)}distanceToPoint(J){return Math.sqrt(this.distanceSqToPoint(J))}distanceSqToPoint(J){let Q=U9.subVectors(J,this.origin).dot(this.direction);if(Q<0)return this.origin.distanceToSquared(J);return U9.copy(this.origin).addScaledVector(this.direction,Q),U9.distanceToSquared(J)}distanceSqToSegment(J,Q,$,W){D6.copy(J).add(Q).multiplyScalar(0.5),t8.copy(Q).sub(J).normalize(),e8.copy(this.origin).sub(D6);let Z=J.distanceTo(Q)*0.5,K=-this.direction.dot(t8),H=e8.dot(this.direction),Y=-e8.dot(t8),X=e8.lengthSq(),U=Math.abs(1-K*K),F,E,G,q;if(U>0)if(F=K*Y-H,E=K*H-Y,q=Z*U,F>=0)if(E>=-q)if(E<=q){let k=1/U;F*=k,E*=k,G=F*(F+K*E+2*H)+E*(K*F+E+2*Y)+X}else E=Z,F=Math.max(0,-(K*E+H)),G=-F*F+E*(E+2*Y)+X;else E=-Z,F=Math.max(0,-(K*E+H)),G=-F*F+E*(E+2*Y)+X;else if(E<=-q)F=Math.max(0,-(-K*Z+H)),E=F>0?-Z:Math.min(Math.max(-Z,-Y),Z),G=-F*F+E*(E+2*Y)+X;else if(E<=q)F=0,E=Math.min(Math.max(-Z,-Y),Z),G=E*(E+2*Y)+X;else F=Math.max(0,-(K*Z+H)),E=F>0?Z:Math.min(Math.max(-Z,-Y),Z),G=-F*F+E*(E+2*Y)+X;else E=K>0?-Z:Z,F=Math.max(0,-(K*E+H)),G=-F*F+E*(E+2*Y)+X;if($)$.copy(this.origin).addScaledVector(this.direction,F);if(W)W.copy(D6).addScaledVector(t8,E);return G}intersectSphere(J,Q){if(J.radius<0)return null;U9.subVectors(J.center,this.origin);let $=U9.dot(this.direction),W=U9.dot(U9)-$*$,Z=J.radius*J.radius;if(W>Z)return null;let K=Math.sqrt(Z-W),H=$-K,Y=$+K;if(Y<0)return null;if(H<0)return this.at(Y,Q);return this.at(H,Q)}intersectsSphere(J){if(J.radius<0)return!1;return this.distanceSqToPoint(J.center)<=J.radius*J.radius}distanceToPlane(J){let Q=J.normal.dot(this.direction);if(Q===0){if(J.distanceToPoint(this.origin)===0)return 0;return null}let $=-(this.origin.dot(J.normal)+J.constant)/Q;return $>=0?$:null}intersectPlane(J,Q){let $=this.distanceToPlane(J);if($===null)return null;return this.at($,Q)}intersectsPlane(J){let Q=J.distanceToPoint(this.origin);if(Q===0)return!0;if(J.normal.dot(this.direction)*Q<0)return!0;return!1}intersectBox(J,Q){let $,W,Z,K,H,Y,X=1/this.direction.x,U=1/this.direction.y,F=1/this.direction.z,E=this.origin;if(X>=0)$=(J.min.x-E.x)*X,W=(J.max.x-E.x)*X;else $=(J.max.x-E.x)*X,W=(J.min.x-E.x)*X;if(U>=0)Z=(J.min.y-E.y)*U,K=(J.max.y-E.y)*U;else Z=(J.max.y-E.y)*U,K=(J.min.y-E.y)*U;if($>K||Z>W)return null;if(Z>$||isNaN($))$=Z;if(K<W||isNaN(W))W=K;if(F>=0)H=(J.min.z-E.z)*F,Y=(J.max.z-E.z)*F;else H=(J.max.z-E.z)*F,Y=(J.min.z-E.z)*F;if($>Y||H>W)return null;if(H>$||$!==$)$=H;if(Y<W||W!==W)W=Y;if(W<0)return null;return this.at($>=0?$:W,Q)}intersectsBox(J){return this.intersectBox(J,U9)!==null}intersectTriangle(J,Q,$,W,Z){let K=this.origin,H=this.direction,Y=H.x,X=H.y,U=H.z,F=J.x-K.x,E=J.y-K.y,G=J.z-K.z,q=Q.x-K.x,k=Q.y-K.y,z=Q.z-K.z,N=$.x-K.x,D=$.y-K.y,I=$.z-K.z,_=Math.abs(Y),B=Math.abs(X),A=Math.abs(U),T,O,L,y,m,S,p,t,P,c,o,v;if(_>=B&&_>=A)if(L=Y,S=F,P=q,v=N,Y>=0)T=X,O=U,y=E,m=G,p=k,t=z,c=D,o=I;else T=U,O=X,y=G,m=E,p=z,t=k,c=I,o=D;else if(B>=A)if(L=X,S=E,P=k,v=D,X>=0)T=U,O=Y,y=G,m=F,p=z,t=q,c=I,o=N;else T=Y,O=U,y=F,m=G,p=q,t=z,c=N,o=I;else if(L=U,S=G,P=z,v=I,U>=0)T=Y,O=X,y=F,m=E,p=q,t=k,c=N,o=D;else T=X,O=Y,y=E,m=F,p=k,t=q,c=D,o=N;if(L===0)return null;let Z0=T/L,u=O/L,a=1/L,Q0=y-Z0*S,L0=m-u*S,i=p-Z0*P,J0=t-u*P,R0=c-Z0*v,P0=o-u*v,w0=R0*J0-P0*i,k0=Q0*P0-L0*R0,N0=i*L0-J0*Q0;if(W){if(w0<0||k0<0||N0<0)return null}else if((w0<0||k0<0||N0<0)&&(w0>0||k0>0||N0>0))return null;let M0=w0+k0+N0;if(M0===0)return null;let B0=a*(w0*S+k0*P+N0*v);if(M0>0?B0<0:B0>0)return null;return this.at(B0/M0,Z)}applyMatrix4(J){return this.origin.applyMatrix4(J),this.direction.transformDirection(J),this}equals(J){return J.origin.equals(this.origin)&&J.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class _Q extends C9{constructor(J){super();this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new m0(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new z9,this.combine=0,this.reflectivity=1,this.refractionRatio=0.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.color.copy(J.color),this.map=J.map,this.lightMap=J.lightMap,this.lightMapIntensity=J.lightMapIntensity,this.aoMap=J.aoMap,this.aoMapIntensity=J.aoMapIntensity,this.specularMap=J.specularMap,this.alphaMap=J.alphaMap,this.envMap=J.envMap,this.envMapRotation.copy(J.envMapRotation),this.combine=J.combine,this.reflectivity=J.reflectivity,this.refractionRatio=J.refractionRatio,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this.wireframeLinecap=J.wireframeLinecap,this.wireframeLinejoin=J.wireframeLinejoin,this.fog=J.fog,this}}var V$=new KJ,f9=new v8,J7=new l9,B$=new x,Q7=new x,$7=new x,W7=new x,O6=new x,Z7=new x,z$=new x,K7=new x;class D9 extends PJ{constructor(J=new bJ,Q=new _Q){super();this.isMesh=!0,this.type="Mesh",this.geometry=J,this.material=Q,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(J,Q){if(super.copy(J,Q),J.morphTargetInfluences!==void 0)this.morphTargetInfluences=J.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(J.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},J.morphTargetDictionary);else this.morphTargetDictionary=void 0;return this.material=Array.isArray(J.material)?J.material.slice():J.material,this.geometry=J.geometry,this}updateMorphTargets(){let Q=this.geometry.morphAttributes,$=Object.keys(Q);if($.length>0){let W=Q[$[0]];if(W!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let Z=0,K=W.length;Z<K;Z++){let H=W[Z].name||String(Z);this.morphTargetInfluences.push(0),this.morphTargetDictionary[H]=Z}}}}getVertexPosition(J,Q){let $=this.geometry,W=$.attributes.position,Z=$.morphAttributes.position,K=$.morphTargetsRelative;Q.fromBufferAttribute(W,J);let H=this.morphTargetInfluences;if(Z&&H){Z7.set(0,0,0);for(let Y=0,X=Z.length;Y<X;Y++){let U=H[Y],F=Z[Y];if(U===0)continue;if(O6.fromBufferAttribute(F,J),K)Z7.addScaledVector(O6,U);else Z7.addScaledVector(O6.sub(Q),U)}Q.add(Z7)}return Q}intersectsFrustum(J){return J.intersectsObject(this)}raycast(J,Q){let $=this.geometry,W=this.material,Z=this.matrixWorld;if(W===void 0)return;if($.boundingSphere===null)$.computeBoundingSphere();if(J7.copy($.boundingSphere),J7.applyMatrix4(Z),f9.copy(J.ray).recast(J.near),J7.containsPoint(f9.origin)===!1){if(f9.intersectSphere(J7,B$)===null)return;if(f9.origin.distanceToSquared(B$)>(J.far-J.near)**2)return}if(V$.copy(Z).invert(),f9.copy(J.ray).applyMatrix4(V$),$.boundingBox!==null){if(f9.intersectsBox($.boundingBox)===!1)return}this._computeIntersections(J,Q,f9)}_computeIntersections(J,Q,$){let W,Z=this.geometry,K=this.material,H=Z.index,Y=Z.attributes.position,X=Z.attributes.uv,U=Z.attributes.uv1,F=Z.attributes.normal,E=Z.groups,G=Z.drawRange;if(H!==null)if(Array.isArray(K))for(let q=0,k=E.length;q<k;q++){let z=E[q],N=K[z.materialIndex],D=Math.max(z.start,G.start),I=Math.min(H.count,Math.min(z.start+z.count,G.start+G.count));for(let _=D,B=I;_<B;_+=3){let A=H.getX(_),T=H.getX(_+1),O=H.getX(_+2);if(W=H7(this,N,J,$,X,U,F,A,T,O),W)W.faceIndex=Math.floor(_/3),W.face.materialIndex=z.materialIndex,Q.push(W)}}else{let q=Math.max(0,G.start),k=Math.min(H.count,G.start+G.count);for(let z=q,N=k;z<N;z+=3){let D=H.getX(z),I=H.getX(z+1),_=H.getX(z+2);if(W=H7(this,K,J,$,X,U,F,D,I,_),W)W.faceIndex=Math.floor(z/3),Q.push(W)}}else if(Y!==void 0)if(Array.isArray(K))for(let q=0,k=E.length;q<k;q++){let z=E[q],N=K[z.materialIndex],D=Math.max(z.start,G.start),I=Math.min(Y.count,Math.min(z.start+z.count,G.start+G.count));for(let _=D,B=I;_<B;_+=3){let A=_,T=_+1,O=_+2;if(W=H7(this,N,J,$,X,U,F,A,T,O),W)W.faceIndex=Math.floor(_/3),W.face.materialIndex=z.materialIndex,Q.push(W)}}else{let q=Math.max(0,G.start),k=Math.min(Y.count,G.start+G.count);for(let z=q,N=k;z<N;z+=3){let D=z,I=z+1,_=z+2;if(W=H7(this,K,J,$,X,U,F,D,I,_),W)W.faceIndex=Math.floor(z/3),Q.push(W)}}}}function GK(J,Q,$,W,Z,K,H,Y){let X;if(Q.side===1)X=W.intersectTriangle(H,K,Z,!0,Y);else X=W.intersectTriangle(Z,K,H,Q.side===0,Y);if(X===null)return null;K7.copy(Y),K7.applyMatrix4(J.matrixWorld);let U=$.ray.origin.distanceTo(K7);if(U<$.near||U>$.far)return null;return{distance:U,point:K7.clone(),object:J}}function H7(J,Q,$,W,Z,K,H,Y,X,U){J.getVertexPosition(Y,Q7),J.getVertexPosition(X,$7),J.getVertexPosition(U,W7);let F=GK(J,Q,$,W,Q7,$7,W7,z$);if(F){let E=new x;if(gJ.getBarycoord(z$,Q7,$7,W7,E),Z)F.uv=gJ.getInterpolatedAttribute(Z,Y,X,U,E,new a0);if(K)F.uv1=gJ.getInterpolatedAttribute(K,Y,X,U,E,new a0);if(H){if(F.normal=gJ.getInterpolatedAttribute(H,Y,X,U,E,new x),F.normal.dot(W.direction)>0)F.normal.multiplyScalar(-1)}let G={a:Y,b:X,c:U,normal:new x,materialIndex:0};gJ.getNormal(Q7,$7,W7,G.normal),F.face=G,F.barycoord=E}return F}class PQ extends _J{constructor(J=null,Q=1,$=1,W,Z,K,H,Y,X=1003,U=1003,F,E){super(null,K,H,Y,X,U,W,Z,F,E);this.isDataTexture=!0,this.image={data:J,width:Q,height:$},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}var h9=new l9,NK=new a0(0.5,0.5),Y7=new x;class U8{constructor(J=new rJ,Q=new rJ,$=new rJ,W=new rJ,Z=new rJ,K=new rJ){this.planes=[J,Q,$,W,Z,K]}set(J,Q,$,W,Z,K){let H=this.planes;return H[0].copy(J),H[1].copy(Q),H[2].copy($),H[3].copy(W),H[4].copy(Z),H[5].copy(K),this}copy(J){let Q=this.planes;for(let $=0;$<6;$++)Q[$].copy(J.planes[$]);return this}setFromProjectionMatrix(J,Q=2000,$=!1){let W=this.planes,Z=J.elements,K=Z[0],H=Z[1],Y=Z[2],X=Z[3],U=Z[4],F=Z[5],E=Z[6],G=Z[7],q=Z[8],k=Z[9],z=Z[10],N=Z[11],D=Z[12],I=Z[13],_=Z[14],B=Z[15];if(W[0].setComponents(X-K,G-U,N-q,B-D).normalize(),W[1].setComponents(X+K,G+U,N+q,B+D).normalize(),W[2].setComponents(X+H,G+F,N+k,B+I).normalize(),W[3].setComponents(X-H,G-F,N-k,B-I).normalize(),$)W[4].setComponents(Y,E,z,_).normalize(),W[5].setComponents(X-Y,G-E,N-z,B-_).normalize();else if(W[4].setComponents(X-Y,G-E,N-z,B-_).normalize(),Q===2000)W[5].setComponents(X+Y,G+E,N+z,B+_).normalize();else if(Q===2001)W[5].setComponents(Y,E,z,_).normalize();else throw Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+Q);return this}intersectsObject(J){if(J.boundingSphere!==void 0){if(J.boundingSphere===null)J.computeBoundingSphere();h9.copy(J.boundingSphere).applyMatrix4(J.matrixWorld)}else{let Q=J.geometry;if(Q.boundingSphere===null)Q.computeBoundingSphere();h9.copy(Q.boundingSphere).applyMatrix4(J.matrixWorld)}return this.intersectsSphere(h9)}intersectsSprite(J){h9.center.set(0,0,0);let Q=NK.distanceTo(J.center);return h9.radius=0.7071067811865476+Q,h9.applyMatrix4(J.matrixWorld),this.intersectsSphere(h9)}intersectsSphere(J){let Q=this.planes,$=J.center,W=-J.radius;for(let Z=0;Z<6;Z++)if(Q[Z].distanceToPoint($)<W)return!1;return!0}intersectsBox(J){let Q=this.planes;for(let $=0;$<6;$++){let W=Q[$];if(Y7.x=W.normal.x>0?J.max.x:J.min.x,Y7.y=W.normal.y>0?J.max.y:J.min.y,Y7.z=W.normal.z>0?J.max.z:J.min.z,W.distanceToPoint(Y7)<0)return!1}return!0}containsPoint(J){let Q=this.planes;for(let $=0;$<6;$++)if(Q[$].distanceToPoint(J)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}var I$=new KJ;class y7{constructor(){this.coordinateSystem=2000,this._frustums=[],this._count=0}setFromArrayCamera(J){let Q=J.cameras,$=this._frustums;for(let W=0;W<Q.length;W++){let Z=Q[W];if(I$.multiplyMatrices(Z.projectionMatrix,Z.matrixWorldInverse),$[W]===void 0)$[W]=new U8;$[W].setFromProjectionMatrix(I$,Z.coordinateSystem,Z.reversedDepth)}return this._count=Q.length,this}getFrustum(J){return this._frustums[J]}intersectsObject(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsObject(J))return!0;return!1}intersectsSprite(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsSprite(J))return!0;return!1}intersectsSphere(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsSphere(J))return!0;return!1}intersectsBox(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsBox(J))return!0;return!1}containsPoint(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].containsPoint(J))return!0;return!1}copy(J){this.coordinateSystem=J.coordinateSystem;let Q=this._frustums,$=J._frustums;for(let W=0;W<J._count;W++){if(Q[W]===void 0)Q[W]=new U8;Q[W].copy($[W])}return this._count=J._count,this}clone(){return new y7().copy(this)}}class f8 extends C9{constructor(J){super();this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new m0(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.color.copy(J.color),this.map=J.map,this.linewidth=J.linewidth,this.linecap=J.linecap,this.linejoin=J.linejoin,this.fog=J.fog,this}}var O7=new x,R7=new x,A$=new KJ,z8=new v8,X7=new l9,R6=new x,_$=new x;class CQ extends PJ{constructor(J=new bJ,Q=new f8){super();this.isLine=!0,this.type="Line",this.geometry=J,this.material=Q,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(J,Q){if(super.copy(J,Q),J.morphTargetInfluences!==void 0)this.morphTargetInfluences=J.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(J.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},J.morphTargetDictionary);else this.morphTargetDictionary=void 0;return this.material=Array.isArray(J.material)?J.material.slice():J.material,this.geometry=J.geometry,this}computeLineDistances(){let J=this.geometry;if(J.index===null){let Q=J.attributes.position,$=[0];for(let W=1,Z=Q.count;W<Z;W++)O7.fromBufferAttribute(Q,W-1),R7.fromBufferAttribute(Q,W),$[W]=$[W-1],$[W]+=O7.distanceTo(R7);J.setAttribute("lineDistance",new hJ($,1))}else S0("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(J){return J.intersectsObject(this)}raycast(J,Q){let $=this.geometry,W=this.matrixWorld,Z=J.params.Line.threshold,K=$.drawRange;if($.boundingSphere===null)$.computeBoundingSphere();if(X7.copy($.boundingSphere),X7.applyMatrix4(W),X7.radius+=Z,J.ray.intersectsSphere(X7)===!1)return;A$.copy(W).invert(),z8.copy(J.ray).applyMatrix4(A$);let H=Z/((this.scale.x+this.scale.y+this.scale.z)/3),Y=H*H,X=this.isLineSegments?2:1,U=$.index,E=$.attributes.position;if(U!==null){let G=Math.max(0,K.start),q=Math.min(U.count,K.start+K.count);for(let k=G,z=q-1;k<z;k+=X){let N=U.getX(k),D=U.getX(k+1),I=U7(this,J,z8,Y,N,D,k);if(I)Q.push(I)}if(this.isLineLoop){let k=U.getX(q-1),z=U.getX(G),N=U7(this,J,z8,Y,k,z,q-1);if(N)Q.push(N)}}else{let G=Math.max(0,K.start),q=Math.min(E.count,K.start+K.count);for(let k=G,z=q-1;k<z;k+=X){let N=U7(this,J,z8,Y,k,k+1,k);if(N)Q.push(N)}if(this.isLineLoop){let k=U7(this,J,z8,Y,q-1,G,q-1);if(k)Q.push(k)}}}updateMorphTargets(){let Q=this.geometry.morphAttributes,$=Object.keys(Q);if($.length>0){let W=Q[$[0]];if(W!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let Z=0,K=W.length;Z<K;Z++){let H=W[Z].name||String(Z);this.morphTargetInfluences.push(0),this.morphTargetDictionary[H]=Z}}}}}function U7(J,Q,$,W,Z,K,H){let Y=J.geometry.attributes.position;if(O7.fromBufferAttribute(Y,Z),R7.fromBufferAttribute(Y,K),$.distanceSqToSegment(O7,R7,R6,_$)>W)return;R6.applyMatrix4(J.matrixWorld);let U=Q.ray.origin.distanceTo(R6);if(U<Q.near||U>Q.far)return;return{distance:U,point:_$.clone().applyMatrix4(J.matrixWorld),index:H,face:null,faceIndex:null,barycoord:null,object:J}}var P$=new x,C$=new x;class v7 extends CQ{constructor(J,Q){super(J,Q);this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let J=this.geometry;if(J.index===null){let Q=J.attributes.position,$=[];for(let W=0,Z=Q.count;W<Z;W+=2)P$.fromBufferAttribute(Q,W),C$.fromBufferAttribute(Q,W+1),$[W]=W===0?0:$[W-1],$[W+1]=$[W]+P$.distanceTo(C$);J.setAttribute("lineDistance",new hJ($,1))}else S0("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}}class D8 extends C9{constructor(J){super();this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new m0(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.color.copy(J.color),this.map=J.map,this.alphaMap=J.alphaMap,this.size=J.size,this.sizeAttenuation=J.sizeAttenuation,this.fog=J.fog,this}}var w$=new KJ,M6=new v8,G7=new l9,N7=new x;class h8 extends PJ{constructor(J=new bJ,Q=new D8){super();this.isPoints=!0,this.type="Points",this.geometry=J,this.material=Q,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(J,Q){if(super.copy(J,Q),J.morphTargetInfluences!==void 0)this.morphTargetInfluences=J.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(J.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},J.morphTargetDictionary);else this.morphTargetDictionary=void 0;return this.material=Array.isArray(J.material)?J.material.slice():J.material,this.geometry=J.geometry,this}intersectsFrustum(J){return J.intersectsObject(this)}raycast(J,Q){let $=this.geometry,W=this.matrixWorld,Z=J.params.Points.threshold,K=$.drawRange;if($.boundingSphere===null)$.computeBoundingSphere();if(G7.copy($.boundingSphere),G7.applyMatrix4(W),G7.radius+=Z,J.ray.intersectsSphere(G7)===!1)return;w$.copy(W).invert(),M6.copy(J.ray).applyMatrix4(w$);let H=Z/((this.scale.x+this.scale.y+this.scale.z)/3),Y=H*H,X=$.index,F=$.attributes.position;if(X!==null){let E=Math.max(0,K.start),G=Math.min(X.count,K.start+K.count);for(let q=E,k=G;q<k;q++){let z=X.getX(q);N7.fromBufferAttribute(F,z),T$(N7,z,Y,W,J,Q,this)}}else{let E=Math.max(0,K.start),G=Math.min(F.count,K.start+K.count);for(let q=E,k=G;q<k;q++)N7.fromBufferAttribute(F,q),T$(N7,q,Y,W,J,Q,this)}}updateMorphTargets(){let Q=this.geometry.morphAttributes,$=Object.keys(Q);if($.length>0){let W=Q[$[0]];if(W!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let Z=0,K=W.length;Z<K;Z++){let H=W[Z].name||String(Z);this.morphTargetInfluences.push(0),this.morphTargetDictionary[H]=Z}}}}}function T$(J,Q,$,W,Z,K,H){let Y=M6.distanceSqToPoint(J);if(Y<$){let X=new x;M6.closestPointToPoint(J,X),X.applyMatrix4(W);let U=Z.ray.origin.distanceTo(X);if(U<Z.near||U>Z.far)return;K.push({distance:U,distanceToRay:Math.sqrt(Y),point:X,index:Q,face:null,faceIndex:null,barycoord:null,object:H})}}class f7 extends _J{constructor(J=[],Q=301,$,W,Z,K,H,Y,X,U){super(J,Q,$,W,Z,K,H,Y,X,U);this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(J){this.image=J}}class w9 extends _J{constructor(J,Q,$=1014,W,Z,K,H=1003,Y=1003,X,U=1026,F=1){if(U!==1026&&U!==1027)throw Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let E={width:J,height:Q,depth:F};super(E,W,Z,K,H,Y,U,$,X);this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(J){return super.copy(J),this.source=new j8(Object.assign({},J.image)),this.compareFunction=J.compareFunction,this}toJSON(J){let Q=super.toJSON(J);return Q.compareFunction=this.compareFunction,Q}}class h7 extends w9{constructor(J,Q=1014,$=301,W,Z,K=1003,H=1003,Y,X=1026){let U={width:J,height:J,depth:1},F=[U,U,U,U,U,U];super(J,J,Q,$,W,Z,K,H,Y,X);this.image=F,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(J){this.image=J}}class b7 extends _J{constructor(J=null){super();this.sourceTexture=J,this.isExternalTexture=!0}copy(J){return super.copy(J),this.sourceTexture=J.sourceTexture,this}}class O8 extends bJ{constructor(J=1,Q=1,$=1,W=1,Z=1,K=1){super();this.type="BoxGeometry",this.parameters={width:J,height:Q,depth:$,widthSegments:W,heightSegments:Z,depthSegments:K};let H=this;W=Math.floor(W),Z=Math.floor(Z),K=Math.floor(K);let Y=[],X=[],U=[],F=[],E=0,G=0;q("z","y","x",-1,-1,$,Q,J,K,Z,0),q("z","y","x",1,-1,$,Q,-J,K,Z,1),q("x","z","y",1,1,J,$,Q,W,K,2),q("x","z","y",1,-1,J,$,-Q,W,K,3),q("x","y","z",1,-1,J,Q,$,W,Z,4),q("x","y","z",-1,-1,J,Q,-$,W,Z,5),this.setIndex(Y),this.setAttribute("position",new hJ(X,3)),this.setAttribute("normal",new hJ(U,3)),this.setAttribute("uv",new hJ(F,2));function q(k,z,N,D,I,_,B,A,T,O,L){let y=_/T,m=B/O,S=_/2,p=B/2,t=A/2,P=T+1,c=O+1,o=0,v=0,Z0=new x;for(let u=0;u<c;u++){let a=u*m-p;for(let Q0=0;Q0<P;Q0++){let L0=Q0*y-S;Z0[k]=L0*D,Z0[z]=a*I,Z0[N]=t,X.push(Z0.x,Z0.y,Z0.z),Z0[k]=0,Z0[z]=0,Z0[N]=A>0?1:-1,U.push(Z0.x,Z0.y,Z0.z),F.push(Q0/T),F.push(1-u/O),o+=1}}for(let u=0;u<O;u++)for(let a=0;a<T;a++){let Q0=E+a+P*u,L0=E+a+P*(u+1),i=E+(a+1)+P*(u+1),J0=E+(a+1)+P*u;Y.push(Q0,L0,J0),Y.push(L0,i,J0),v+=6}H.addGroup(G,v,L),G+=v,E+=o}}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new O8(J.width,J.height,J.depth,J.widthSegments,J.heightSegments,J.depthSegments)}}class b8 extends bJ{constructor(J=1,Q=1,$=1,W=1){super();this.type="PlaneGeometry",this.parameters={width:J,height:Q,widthSegments:$,heightSegments:W};let Z=J/2,K=Q/2,H=Math.floor($),Y=Math.floor(W),X=H+1,U=Y+1,F=J/H,E=Q/Y,G=[],q=[],k=[],z=[];for(let N=0;N<U;N++){let D=N*E-K;for(let I=0;I<X;I++){let _=I*F-Z;q.push(_,-D,0),k.push(0,0,1),z.push(I/H),z.push(1-N/Y)}}for(let N=0;N<Y;N++)for(let D=0;D<H;D++){let I=D+X*N,_=D+X*(N+1),B=D+1+X*(N+1),A=D+1+X*N;G.push(I,_,A),G.push(_,B,A)}this.setIndex(G),this.setAttribute("position",new hJ(q,3)),this.setAttribute("normal",new hJ(k,3)),this.setAttribute("uv",new hJ(z,2))}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new b8(J.width,J.height,J.widthSegments,J.heightSegments)}}function d9(J){let Q={};for(let $ in J){Q[$]={};for(let W in J[$]){let Z=J[$][W];if(S$(Z))if(Z.isRenderTargetTexture)S0("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),Q[$][W]=null;else Q[$][W]=Z.clone();else if(Array.isArray(Z))if(S$(Z[0])){let K=[];for(let H=0,Y=Z.length;H<Y;H++)K[H]=Z[H].clone();Q[$][W]=K}else Q[$][W]=Z.slice();else Q[$][W]=Z}}return Q}function CJ(J){let Q={};for(let $=0;$<J.length;$++){let W=d9(J[$]);for(let Z in W)Q[Z]=W[Z]}return Q}function S$(J){return J&&(J.isColor||J.isMatrix3||J.isMatrix4||J.isVector2||J.isVector3||J.isVector4||J.isTexture||J.isQuaternion)}function EK(J){let Q=[];for(let $=0;$<J.length;$++)Q.push(J[$].clone());return Q}function wQ(J){let Q=J.getRenderTarget();if(Q===null)return J.outputColorSpace;if(Q.isXRRenderTarget===!0)return Q.texture.colorSpace;return u0.workingColorSpace}var gW={clone:d9,merge:CJ},qK=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,FK=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class O9 extends C9{constructor(J){super();if(this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=qK,this.fragmentShader=FK,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,J!==void 0)this.setValues(J)}copy(J){return super.copy(J),this.fragmentShader=J.fragmentShader,this.vertexShader=J.vertexShader,this.uniforms=d9(J.uniforms),this.uniformsGroups=EK(J.uniformsGroups),this.defines=Object.assign({},J.defines),this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this.fog=J.fog,this.lights=J.lights,this.clipping=J.clipping,this.extensions=Object.assign({},J.extensions),this.glslVersion=J.glslVersion,this.defaultAttributeValues=Object.assign({},J.defaultAttributeValues),this.index0AttributeName=J.index0AttributeName,this.uniformsNeedUpdate=J.uniformsNeedUpdate,this}toJSON(J){let Q=super.toJSON(J);Q.glslVersion=this.glslVersion,Q.uniforms={};for(let W in this.uniforms){let K=this.uniforms[W].value;if(K&&K.isTexture)Q.uniforms[W]={type:"t",value:K.toJSON(J).uuid};else if(K&&K.isColor)Q.uniforms[W]={type:"c",value:K.getHex()};else if(K&&K.isVector2)Q.uniforms[W]={type:"v2",value:K.toArray()};else if(K&&K.isVector3)Q.uniforms[W]={type:"v3",value:K.toArray()};else if(K&&K.isVector4)Q.uniforms[W]={type:"v4",value:K.toArray()};else if(K&&K.isMatrix3)Q.uniforms[W]={type:"m3",value:K.toArray()};else if(K&&K.isMatrix4)Q.uniforms[W]={type:"m4",value:K.toArray()};else Q.uniforms[W]={value:K}}if(Object.keys(this.defines).length>0)Q.defines=this.defines;Q.vertexShader=this.vertexShader,Q.fragmentShader=this.fragmentShader,Q.lights=this.lights,Q.clipping=this.clipping;let $={};for(let W in this.extensions)if(this.extensions[W]===!0)$[W]=!0;if(Object.keys($).length>0)Q.extensions=$;return Q}fromJSON(J,Q){if(super.fromJSON(J,Q),J.uniforms!==void 0)for(let $ in J.uniforms){let W=J.uniforms[$];switch(this.uniforms[$]={},W.type){case"t":this.uniforms[$].value=Q[W.value]||null;break;case"c":this.uniforms[$].value=new m0().setHex(W.value);break;case"v2":this.uniforms[$].value=new a0().fromArray(W.value);break;case"v3":this.uniforms[$].value=new x().fromArray(W.value);break;case"v4":this.uniforms[$].value=new XJ().fromArray(W.value);break;case"m3":this.uniforms[$].value=new f0().fromArray(W.value);break;case"m4":this.uniforms[$].value=new KJ().fromArray(W.value);break;default:this.uniforms[$].value=W.value}}if(J.defines!==void 0)this.defines=J.defines;if(J.vertexShader!==void 0)this.vertexShader=J.vertexShader;if(J.fragmentShader!==void 0)this.fragmentShader=J.fragmentShader;if(J.glslVersion!==void 0)this.glslVersion=J.glslVersion;if(J.extensions!==void 0)for(let $ in J.extensions)this.extensions[$]=J.extensions[$];if(J.lights!==void 0)this.lights=J.lights;if(J.clipping!==void 0)this.clipping=J.clipping;return this}}class TQ extends O9{constructor(J){super(J);this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class SQ extends C9{constructor(J){super();this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=3200,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(J)}copy(J){return super.copy(J),this.depthPacking=J.depthPacking,this.map=J.map,this.alphaMap=J.alphaMap,this.displacementMap=J.displacementMap,this.displacementScale=J.displacementScale,this.displacementBias=J.displacementBias,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this}}class jQ extends C9{constructor(J){super();this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(J)}copy(J){return super.copy(J),this.map=J.map,this.alphaMap=J.alphaMap,this.displacementMap=J.displacementMap,this.displacementScale=J.displacementScale,this.displacementBias=J.displacementBias,this}}function W8(J,Q){if(!J||J.constructor===Q)return J;if(typeof Q.BYTES_PER_ELEMENT==="number")return new Q(J);return Array.prototype.slice.call(J)}function E7(J){return J!==void 0&&J.inTangents!==void 0&&J.outTangents!==void 0}class u9{constructor(J,Q,$,W){this.parameterPositions=J,this._cachedIndex=0,this.resultBuffer=W!==void 0?W:new Q.constructor($),this.sampleValues=Q,this.valueSize=$,this.settings=null,this.DefaultSettings_={}}evaluate(J){let Q=this.parameterPositions,$=this._cachedIndex,W=Q[$],Z=Q[$-1];$:{J:{let K;Q:{W:if(!(J<W)){for(let H=$+2;;){if(W===void 0){if(J<Z)break W;return $=Q.length,this._cachedIndex=$,this.copySampleValue_($-1)}if($===H)break;if(Z=W,W=Q[++$],J<W)break J}K=Q.length;break Q}if(!(J>=Z)){let H=Q[1];if(J<H)$=2,Z=H;for(let Y=$-2;;){if(Z===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if($===Y)break;if(W=Z,Z=Q[--$-1],J>=Z)break J}K=$,$=0;break Q}break $}while($<K){let H=$+K>>>1;if(J<Q[H])K=H;else $=H+1}if(W=Q[$],Z=Q[$-1],Z===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(W===void 0)return $=Q.length,this._cachedIndex=$,this.copySampleValue_($-1)}this._cachedIndex=$,this.intervalChanged_($,Z,W)}return this.interpolate_($,Z,J,W)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(J){let Q=this.resultBuffer,$=this.sampleValues,W=this.valueSize,Z=J*W;for(let K=0;K!==W;++K)Q[K]=$[Z+K];return Q}interpolate_(){throw Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}}class yQ extends u9{constructor(J,Q,$,W){super(J,Q,$,W);this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:2400,endingEnd:2400}}intervalChanged_(J,Q,$){let W=this.parameterPositions,Z=J-2,K=J+1,H=W[Z],Y=W[K];if(H===void 0)switch(this.getSettings_().endingStart){case 2401:Z=J,H=2*Q-$;break;case 2402:Z=W.length-2,H=Q+W[Z]-W[Z+1];break;default:Z=J,H=$}if(Y===void 0)switch(this.getSettings_().endingEnd){case 2401:K=J,Y=2*$-Q;break;case 2402:K=1,Y=$+W[1]-W[0];break;default:K=J-1,Y=Q}let X=($-Q)*0.5,U=this.valueSize;this._weightPrev=X/(Q-H),this._weightNext=X/(Y-$),this._offsetPrev=Z*U,this._offsetNext=K*U}interpolate_(J,Q,$,W){let Z=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=this._offsetPrev,F=this._offsetNext,E=this._weightPrev,G=this._weightNext,q=($-Q)/(W-Q),k=q*q,z=k*q,N=-E*z+2*E*k-E*q,D=(1+E)*z+(-1.5-2*E)*k+(-0.5+E)*q+1,I=(-1-G)*z+(1.5+G)*k+0.5*q,_=G*z-G*k;for(let B=0;B!==H;++B)Z[B]=N*K[U+B]+D*K[X+B]+I*K[Y+B]+_*K[F+B];return Z}}class vQ extends u9{constructor(J,Q,$,W){super(J,Q,$,W)}interpolate_(J,Q,$,W){let Z=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=($-Q)/(W-Q),F=1-U;for(let E=0;E!==H;++E)Z[E]=K[X+E]*F+K[Y+E]*U;return Z}}class fQ extends u9{constructor(J,Q,$,W){super(J,Q,$,W)}interpolate_(J){return this.copySampleValue_(J-1)}}class hQ extends u9{interpolate_(J,Q,$,W){let Z=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=this.inTangents,F=this.outTangents;if(!U||!F){let q=($-Q)/(W-Q),k=1-q;for(let z=0;z!==H;++z)Z[z]=K[X+z]*k+K[Y+z]*q;return Z}let E=H*2,G=J-1;for(let q=0;q!==H;++q){let k=K[X+q],z=K[Y+q],N=G*E+q*2,D=F[N],I=F[N+1],_=J*E+q*2,B=U[_],A=U[_+1],T=OK($,Q,D,B,W);Z[q]=pW(T,k,I,A,z)}return Z}}function pW(J,Q,$,W,Z){let K=1-J;return K*K*K*Q+3*K*K*J*$+3*K*J*J*W+J*J*J*Z}function DK(J,Q,$,W,Z){let K=1-J;return 3*K*K*($-Q)+6*K*J*(W-$)+3*J*J*(Z-W)}function OK(J,Q,$,W,Z){let K=(J-Q)/(Z-Q);for(let H=0;H<8;H++){let Y=pW(K,Q,$,W,Z)-J;if(Math.abs(Y)<0.0000000001)break;let X=DK(K,Q,$,W,Z);if(Math.abs(X)<0.0000000001)break;K=Math.max(0,Math.min(1,K-Y/X))}return K}class lJ{constructor(J,Q,$,W){if(J===void 0)throw Error("THREE.KeyframeTrack: track name is undefined");if(Q===void 0||Q.length===0)throw Error("THREE.KeyframeTrack: no keyframes in track named "+J);this.name=J,this.times=W8(Q,this.TimeBufferType),this.values=W8($,this.ValueBufferType),this.setInterpolation(W||this.DefaultInterpolation)}static toJSON(J){let Q=J.constructor,$;if(Q.toJSON!==this.toJSON)$=Q.toJSON(J);else{$={name:J.name,times:W8(J.times,Array),values:W8(J.values,Array)};let W=J.getInterpolation();if(W!==J.DefaultInterpolation)$.interpolation=W;if(E7(J.settings))$.settings={inTangents:W8(J.settings.inTangents,Array),outTangents:W8(J.settings.outTangents,Array)}}return $.type=J.ValueTypeName,$}InterpolantFactoryMethodDiscrete(J){return new fQ(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodLinear(J){return new vQ(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodSmooth(J){return new yQ(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodBezier(J){let Q=new hQ(this.times,this.values,this.getValueSize(),J);if(this.settings)Q.inTangents=this.settings.inTangents,Q.outTangents=this.settings.outTangents;return Q}setInterpolation(J){let Q;switch(J){case 2300:Q=this.InterpolantFactoryMethodDiscrete;break;case 2301:Q=this.InterpolantFactoryMethodLinear;break;case 2302:Q=this.InterpolantFactoryMethodSmooth;break;case 2303:Q=this.InterpolantFactoryMethodBezier;break}if(Q===void 0){let $="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(J!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error($);return S0("KeyframeTrack:",$),this}return this.createInterpolant=Q,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return 2300;case this.InterpolantFactoryMethodLinear:return 2301;case this.InterpolantFactoryMethodSmooth:return 2302;case this.InterpolantFactoryMethodBezier:return 2303}}getValueSize(){return this.values.length/this.times.length}shift(J){if(J!==0){let Q=this.times;for(let $=0,W=Q.length;$!==W;++$)Q[$]+=J;if(E7(this.settings))j$(this.settings.inTangents,J),j$(this.settings.outTangents,J)}return this}scale(J){if(J!==1){let Q=this.times;for(let $=0,W=Q.length;$!==W;++$)Q[$]*=J;if(E7(this.settings))y$(this.settings.inTangents,J),y$(this.settings.outTangents,J)}return this}trim(J,Q){let $=this.times,W=$.length,Z=0,K=W-1;while(Z!==W&&$[Z]<J)++Z;while(K!==-1&&$[K]>Q)--K;if(++K,Z!==0||K!==W){if(Z>=K)K=Math.max(K,1),Z=K-1;let H=this.getValueSize();this.times=$.slice(Z,K),this.values=this.values.slice(Z*H,K*H)}return this}validate(){let J=!0,Q=this.getValueSize();if(Q-Math.floor(Q)!==0)v0("KeyframeTrack: Invalid value size in track.",this),J=!1;let $=this.times,W=this.values,Z=$.length;if(Z===0)v0("KeyframeTrack: Track is empty.",this),J=!1;let K=null;for(let H=0;H!==Z;H++){let Y=$[H];if(typeof Y==="number"&&isNaN(Y)){v0("KeyframeTrack: Time is not a valid number.",this,H,Y),J=!1;break}if(K!==null&&K>Y){v0("KeyframeTrack: Out of order keys.",this,H,Y,K),J=!1;break}K=Y}if(W!==void 0){if(uZ(W))for(let H=0,Y=W.length;H!==Y;++H){let X=W[H];if(isNaN(X)){v0("KeyframeTrack: Value is not a valid number.",this,H,X),J=!1;break}}}return J}optimize(){let J=this.times.slice(),Q=this.values.slice(),$=this.getValueSize(),W=this.getInterpolation()===2302,Z=J.length-1,K=1;for(let H=1;H<Z;++H){let Y=!1,X=J[H],U=J[H+1];if(X!==U&&(H!==1||X!==J[0]))if(!W){let F=H*$,E=F-$,G=F+$;for(let q=0;q!==$;++q){let k=Q[F+q];if(k!==Q[E+q]||k!==Q[G+q]){Y=!0;break}}}else Y=!0;if(Y){if(H!==K){J[K]=J[H];let F=H*$,E=K*$;for(let G=0;G!==$;++G)Q[E+G]=Q[F+G]}++K}}if(Z>0){J[K]=J[Z];for(let H=Z*$,Y=K*$,X=0;X!==$;++X)Q[Y+X]=Q[H+X];++K}if(K!==J.length)this.times=J.slice(0,K),this.values=Q.slice(0,K*$);else this.times=J,this.values=Q;return this}clone(){let J=this.times.slice(),Q=this.values.slice(),W=new this.constructor(this.name,J,Q);if(W.createInterpolant=this.createInterpolant,E7(this.settings))W.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()};return W}}function j$(J,Q){for(let $=0,W=J.length;$!==W;$+=2)J[$]+=Q}function y$(J,Q){for(let $=0,W=J.length;$!==W;$+=2)J[$]*=Q}lJ.prototype.ValueTypeName="";lJ.prototype.TimeBufferType=Float32Array;lJ.prototype.ValueBufferType=Float32Array;lJ.prototype.DefaultInterpolation=2301;class c9 extends lJ{constructor(J,Q,$){super(J,Q,$)}}c9.prototype.ValueTypeName="bool";c9.prototype.ValueBufferType=Array;c9.prototype.DefaultInterpolation=2300;c9.prototype.InterpolantFactoryMethodLinear=void 0;c9.prototype.InterpolantFactoryMethodSmooth=void 0;class bQ extends lJ{constructor(J,Q,$,W){super(J,Q,$,W)}}bQ.prototype.ValueTypeName="color";class xQ extends lJ{constructor(J,Q,$,W){super(J,Q,$,W)}}xQ.prototype.ValueTypeName="number";class gQ extends u9{constructor(J,Q,$,W){super(J,Q,$,W)}interpolate_(J,Q,$,W){let Z=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=($-Q)/(W-Q),X=J*H;for(let U=X+H;X!==U;X+=4)F9.slerpFlat(Z,0,K,X-H,K,X,Y);return Z}}class x7 extends lJ{constructor(J,Q,$,W){super(J,Q,$,W)}InterpolantFactoryMethodLinear(J){return new gQ(this.times,this.values,this.getValueSize(),J)}}x7.prototype.ValueTypeName="quaternion";x7.prototype.InterpolantFactoryMethodSmooth=void 0;class n9 extends lJ{constructor(J,Q,$){super(J,Q,$)}}n9.prototype.ValueTypeName="string";n9.prototype.ValueBufferType=Array;n9.prototype.DefaultInterpolation=2300;n9.prototype.InterpolantFactoryMethodLinear=void 0;n9.prototype.InterpolantFactoryMethodSmooth=void 0;class pQ extends lJ{constructor(J,Q,$,W){super(J,Q,$,W)}}pQ.prototype.ValueTypeName="vector";class mQ{constructor(J,Q,$){let W=this,Z=!1,K=0,H=0,Y=void 0,X=[];this.onStart=void 0,this.onLoad=J,this.onProgress=Q,this.onError=$,this._abortController=null,this.itemStart=function(U){if(H++,Z===!1){if(W.onStart!==void 0)W.onStart(U,K,H)}Z=!0},this.itemEnd=function(U){if(K++,W.onProgress!==void 0)W.onProgress(U,K,H);if(K===H){if(Z=!1,W.onLoad!==void 0)W.onLoad()}},this.itemError=function(U){if(W.onError!==void 0)W.onError(U)},this.resolveURL=function(U){if(U=U.normalize("NFC"),Y)return Y(U);return U},this.setURLModifier=function(U){return Y=U,this},this.addHandler=function(U,F){return X.push(U,F),this},this.removeHandler=function(U){let F=X.indexOf(U);if(F!==-1)X.splice(F,2);return this},this.getHandler=function(U){for(let F=0,E=X.length;F<E;F+=2){let G=X[F],q=X[F+1];if(G.global)G.lastIndex=0;if(G.test(U))return q}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){if(!this._abortController)this._abortController=new AbortController;return this._abortController}}var mW=new mQ;class lQ{constructor(J){if(this.manager=J!==void 0?J:mW,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(J,Q){let $=this;return new Promise(function(W,Z){$.load(J,W,Q,Z)})}parse(){}setCrossOrigin(J){return this.crossOrigin=J,this}setWithCredentials(J){return this.withCredentials=J,this}setPath(J){return this.path=J,this}setResourcePath(J){return this.resourcePath=J,this}setRequestHeader(J){return this.requestHeader=J,this}setPriority(J){return this.priority=J,this}setCache(J){return this.cache=J,this}abort(){return this}}lQ.DEFAULT_MATERIAL_NAME="__DEFAULT";var q7=new x,F7=new F9,aJ=new x;class g7 extends PJ{constructor(){super();this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new KJ,this.projectionMatrix=new KJ,this.projectionMatrixInverse=new KJ,this.coordinateSystem=2000,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(J,Q){return super.copy(J,Q),this.matrixWorldInverse.copy(J.matrixWorldInverse),this.projectionMatrix.copy(J.projectionMatrix),this.projectionMatrixInverse.copy(J.projectionMatrixInverse),this.coordinateSystem=J.coordinateSystem,this}getWorldDirection(J){return super.getWorldDirection(J).negate()}updateMatrixWorld(J){if(super.updateMatrixWorld(J),this.matrixWorld.decompose(q7,F7,aJ),aJ.x===1&&aJ.y===1&&aJ.z===1)this.matrixWorldInverse.copy(this.matrixWorld).invert();else this.matrixWorldInverse.compose(q7,F7,aJ.set(1,1,1)).invert()}updateWorldMatrix(J,Q,$=!1){if(super.updateWorldMatrix(J,Q,$),this.matrixWorld.decompose(q7,F7,aJ),aJ.x===1&&aJ.y===1&&aJ.z===1)this.matrixWorldInverse.copy(this.matrixWorld).invert();else this.matrixWorldInverse.compose(q7,F7,aJ.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}var B9=new x,v$=new a0,f$=new a0;class SJ extends g7{constructor(J=50,Q=1,$=0.1,W=2000){super();this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=J,this.zoom=1,this.near=$,this.far=W,this.focus=10,this.aspect=Q,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(J,Q){return super.copy(J,Q),this.fov=J.fov,this.zoom=J.zoom,this.near=J.near,this.far=J.far,this.focus=J.focus,this.aspect=J.aspect,this.view=J.view===null?null:Object.assign({},J.view),this.filmGauge=J.filmGauge,this.filmOffset=J.filmOffset,this}setFocalLength(J){let Q=0.5*this.getFilmHeight()/J;this.fov=D7*2*Math.atan(Q),this.updateProjectionMatrix()}getFocalLength(){let J=Math.tan(a7*0.5*this.fov);return 0.5*this.getFilmHeight()/J}getEffectiveFOV(){return D7*2*Math.atan(Math.tan(a7*0.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(J,Q,$){B9.set(-1,-1,0.5).applyMatrix4(this.projectionMatrixInverse),Q.set(B9.x,B9.y).multiplyScalar(-J/B9.z),B9.set(1,1,0.5).applyMatrix4(this.projectionMatrixInverse),$.set(B9.x,B9.y).multiplyScalar(-J/B9.z)}getViewSize(J,Q){return this.getViewBounds(J,v$,f$),Q.subVectors(f$,v$)}setViewOffset(J,Q,$,W,Z,K){if(this.aspect=J/Q,this.view===null)this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};this.view.enabled=!0,this.view.fullWidth=J,this.view.fullHeight=Q,this.view.offsetX=$,this.view.offsetY=W,this.view.width=Z,this.view.height=K,this.updateProjectionMatrix()}clearViewOffset(){if(this.view!==null)this.view.enabled=!1;this.updateProjectionMatrix()}updateProjectionMatrix(){let J=this.near,Q=J*Math.tan(a7*0.5*this.fov)/this.zoom,$=2*Q,W=this.aspect*$,Z=-0.5*W,K=this.view;if(this.view!==null&&this.view.enabled){let{fullWidth:Y,fullHeight:X}=K;Z+=K.offsetX*W/Y,Q-=K.offsetY*$/X,W*=K.width/Y,$*=K.height/X}let H=this.filmOffset;if(H!==0)Z+=J*H/this.getFilmWidth();this.projectionMatrix.makePerspective(Z,Z+W,Q,Q-$,J,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(J){let Q=super.toJSON(J);if(Q.object.fov=this.fov,Q.object.zoom=this.zoom,Q.object.near=this.near,Q.object.far=this.far,Q.object.focus=this.focus,Q.object.aspect=this.aspect,this.view!==null)Q.object.view=Object.assign({},this.view);return Q.object.filmGauge=this.filmGauge,Q.object.filmOffset=this.filmOffset,Q}}class dQ extends g7{constructor(J=-1,Q=1,$=1,W=-1,Z=0.1,K=2000){super();this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=J,this.right=Q,this.top=$,this.bottom=W,this.near=Z,this.far=K,this.updateProjectionMatrix()}copy(J,Q){return super.copy(J,Q),this.left=J.left,this.right=J.right,this.top=J.top,this.bottom=J.bottom,this.near=J.near,this.far=J.far,this.zoom=J.zoom,this.view=J.view===null?null:Object.assign({},J.view),this}setViewOffset(J,Q,$,W,Z,K){if(this.view===null)this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};this.view.enabled=!0,this.view.fullWidth=J,this.view.fullHeight=Q,this.view.offsetX=$,this.view.offsetY=W,this.view.width=Z,this.view.height=K,this.updateProjectionMatrix()}clearViewOffset(){if(this.view!==null)this.view.enabled=!1;this.updateProjectionMatrix()}updateProjectionMatrix(){let J=(this.right-this.left)/(2*this.zoom),Q=(this.top-this.bottom)/(2*this.zoom),$=(this.right+this.left)/2,W=(this.top+this.bottom)/2,Z=$-J,K=$+J,H=W+Q,Y=W-Q;if(this.view!==null&&this.view.enabled){let X=(this.right-this.left)/this.view.fullWidth/this.zoom,U=(this.top-this.bottom)/this.view.fullHeight/this.zoom;Z+=X*this.view.offsetX,K=Z+X*this.view.width,H-=U*this.view.offsetY,Y=H-U*this.view.height}this.projectionMatrix.makeOrthographic(Z,K,H,Y,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(J){let Q=super.toJSON(J);if(Q.object.zoom=this.zoom,Q.object.left=this.left,Q.object.right=this.right,Q.object.top=this.top,Q.object.bottom=this.bottom,Q.object.near=this.near,Q.object.far=this.far,this.view!==null)Q.object.view=Object.assign({},this.view);return Q}}var Z8=-90,K8=1;class x8 extends PJ{constructor(J,Q,$){super();this.type="CubeCamera",this.renderTarget=$,this.coordinateSystem=null,this.activeMipmapLevel=0;let W=new SJ(Z8,K8,J,Q);W.layers=this.layers,this.add(W);let Z=new SJ(Z8,K8,J,Q);Z.layers=this.layers,this.add(Z);let K=new SJ(Z8,K8,J,Q);K.layers=this.layers,this.add(K);let H=new SJ(Z8,K8,J,Q);H.layers=this.layers,this.add(H);let Y=new SJ(Z8,K8,J,Q);Y.layers=this.layers,this.add(Y);let X=new SJ(Z8,K8,J,Q);X.layers=this.layers,this.add(X)}updateCoordinateSystem(){let J=this.coordinateSystem,Q=this.children.concat(),[$,W,Z,K,H,Y]=Q;for(let X of Q)this.remove(X);if(J===2000)$.up.set(0,1,0),$.lookAt(1,0,0),W.up.set(0,1,0),W.lookAt(-1,0,0),Z.up.set(0,0,-1),Z.lookAt(0,1,0),K.up.set(0,0,1),K.lookAt(0,-1,0),H.up.set(0,1,0),H.lookAt(0,0,1),Y.up.set(0,1,0),Y.lookAt(0,0,-1);else if(J===2001)$.up.set(0,-1,0),$.lookAt(-1,0,0),W.up.set(0,-1,0),W.lookAt(1,0,0),Z.up.set(0,0,1),Z.lookAt(0,1,0),K.up.set(0,0,-1),K.lookAt(0,-1,0),H.up.set(0,-1,0),H.lookAt(0,0,1),Y.up.set(0,-1,0),Y.lookAt(0,0,-1);else throw Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+J);for(let X of Q)this.add(X),X.updateMatrixWorld()}update(J,Q){if(this.parent===null)this.updateMatrixWorld();let{renderTarget:$,activeMipmapLevel:W}=this;if(this.coordinateSystem!==J.coordinateSystem)this.coordinateSystem=J.coordinateSystem,this.updateCoordinateSystem();let[Z,K,H,Y,X,U]=this.children,F=J.getRenderTarget(),E=J.getActiveCubeFace(),G=J.getActiveMipmapLevel(),q=J.xr.enabled;J.xr.enabled=!1;let k=$.texture.mipmapsAutoUpdate;$.texture.mipmapsAutoUpdate=!1;let z=!1;if(J.isWebGLRenderer===!0)z=J.state.buffers.depth.getReversed();else z=J.reversedDepthBuffer;if(J.setRenderTarget($,0,W),z&&J.autoClear===!1)J.clearDepth();if(J.render(Q,Z),J.setRenderTarget($,1,W),z&&J.autoClear===!1)J.clearDepth();if(J.render(Q,K),J.setRenderTarget($,2,W),z&&J.autoClear===!1)J.clearDepth();if(J.render(Q,H),J.setRenderTarget($,3,W),z&&J.autoClear===!1)J.clearDepth();if(J.render(Q,Y),J.setRenderTarget($,4,W),z&&J.autoClear===!1)J.clearDepth();if(J.render(Q,X),$.texture.mipmapsAutoUpdate=k,J.setRenderTarget($,5,W),z&&J.autoClear===!1)J.clearDepth();J.render(Q,U),J.setRenderTarget(F,E,G),J.xr.enabled=q,$.texture.needsPMREMUpdate=!0}}class uQ extends SJ{constructor(J=[]){super();this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=J,this.perCameraFrustumCulled=!1}}var cQ="\\[\\]\\.:\\/",RK=new RegExp("["+cQ+"]","g"),nQ="[^"+cQ+"]",MK="[^"+cQ.replace("\\.","")+"]",kK=/((?:WC+[\/:])*)/.source.replace("WC",nQ),LK=/(WCOD+)?/.source.replace("WCOD",MK),VK=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",nQ),BK=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",nQ),zK=new RegExp("^"+kK+LK+VK+BK+"$"),IK=["material","materials","bones","map"];class lW{constructor(J,Q,$){let W=$||r0.parseTrackName(Q);this._targetGroup=J,this._bindings=J.subscribe_(Q,W)}getValue(J,Q){this.bind();let $=this._targetGroup.nCachedObjects_,W=this._bindings[$];if(W!==void 0)W.getValue(J,Q)}setValue(J,Q){let $=this._bindings;for(let W=this._targetGroup.nCachedObjects_,Z=$.length;W!==Z;++W)$[W].setValue(J,Q)}bind(){let J=this._bindings;for(let Q=this._targetGroup.nCachedObjects_,$=J.length;Q!==$;++Q)J[Q].bind()}unbind(){let J=this._bindings;for(let Q=this._targetGroup.nCachedObjects_,$=J.length;Q!==$;++Q)J[Q].unbind()}}class r0{constructor(J,Q,$){this.path=Q,this.parsedPath=$||r0.parseTrackName(Q),this.node=r0.findNode(J,this.parsedPath.nodeName),this.rootNode=J,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(J,Q,$){if(!(J&&J.isAnimationObjectGroup))return new r0(J,Q,$);else return new r0.Composite(J,Q,$)}static sanitizeNodeName(J){return J.replace(/\s/g,"_").replace(RK,"")}static parseTrackName(J){let Q=zK.exec(J);if(Q===null)throw Error("THREE.PropertyBinding: Cannot parse trackName: "+J);let $={nodeName:Q[2],objectName:Q[3],objectIndex:Q[4],propertyName:Q[5],propertyIndex:Q[6]},W=$.nodeName&&$.nodeName.lastIndexOf(".");if(W!==void 0&&W!==-1){let Z=$.nodeName.substring(W+1);if(IK.indexOf(Z)!==-1)$.nodeName=$.nodeName.substring(0,W),$.objectName=Z}if($.propertyName===null||$.propertyName.length===0)throw Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+J);return $}static findNode(J,Q){if(Q===void 0||Q===""||Q==="."||Q===-1||Q===J.name||Q===J.uuid)return J;if(J.skeleton){let $=J.skeleton.getBoneByName(Q);if($!==void 0)return $}if(J.children){let $=function(Z){for(let K=0;K<Z.length;K++){let H=Z[K];if(H.name===Q||H.uuid===Q)return H;let Y=$(H.children);if(Y)return Y}return null},W=$(J.children);if(W)return W}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(J,Q){J[Q]=this.targetObject[this.propertyName]}_getValue_array(J,Q){let $=this.resolvedProperty;for(let W=0,Z=$.length;W!==Z;++W)J[Q++]=$[W]}_getValue_arrayElement(J,Q){J[Q]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(J,Q){this.resolvedProperty.toArray(J,Q)}_setValue_direct(J,Q){this.targetObject[this.propertyName]=J[Q]}_setValue_direct_setNeedsUpdate(J,Q){this.targetObject[this.propertyName]=J[Q],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(J,Q){this.targetObject[this.propertyName]=J[Q],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(J,Q){let $=this.resolvedProperty;for(let W=0,Z=$.length;W!==Z;++W)$[W]=J[Q++]}_setValue_array_setNeedsUpdate(J,Q){let $=this.resolvedProperty;for(let W=0,Z=$.length;W!==Z;++W)$[W]=J[Q++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(J,Q){let $=this.resolvedProperty;for(let W=0,Z=$.length;W!==Z;++W)$[W]=J[Q++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q]}_setValue_arrayElement_setNeedsUpdate(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(J,Q){this.resolvedProperty.fromArray(J,Q)}_setValue_fromArray_setNeedsUpdate(J,Q){this.resolvedProperty.fromArray(J,Q),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(J,Q){this.resolvedProperty.fromArray(J,Q),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(J,Q){this.bind(),this.getValue(J,Q)}_setValue_unbound(J,Q){this.bind(),this.setValue(J,Q)}bind(){let J=this.node,Q=this.parsedPath,$=Q.objectName,W=Q.propertyName,Z=Q.propertyIndex;if(!J)J=r0.findNode(this.rootNode,Q.nodeName),this.node=J;if(this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!J){S0("PropertyBinding: No target node found for track: "+this.path+".");return}if($){let X=Q.objectIndex;switch($){case"materials":if(!J.material){v0("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!J.material.materials){v0("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}J=J.material.materials;break;case"bones":if(!J.skeleton){v0("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}J=J.skeleton.bones;for(let U=0;U<J.length;U++)if(J[U].name===X){X=U;break}break;case"map":if("map"in J){J=J.map;break}if(!J.material){v0("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!J.material.map){v0("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}J=J.material.map;break;default:if(J[$]===void 0){v0("PropertyBinding: Can not bind to objectName of node undefined.",this);return}J=J[$]}if(X!==void 0){if(J[X]===void 0){v0("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,J);return}J=J[X]}}let K=J[W];if(K===void 0){let X=Q.nodeName;v0("PropertyBinding: Trying to update property for track: "+X+"."+W+" but it wasn't found.",J);return}let H=this.Versioning.None;if(this.targetObject=J,J.isMaterial===!0)H=this.Versioning.NeedsUpdate;else if(J.isObject3D===!0)H=this.Versioning.MatrixWorldNeedsUpdate;let Y=this.BindingType.Direct;if(Z!==void 0){if(W==="morphTargetInfluences"){if(!J.geometry){v0("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!J.geometry.morphAttributes){v0("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}if(J.morphTargetDictionary[Z]!==void 0)Z=J.morphTargetDictionary[Z]}Y=this.BindingType.ArrayElement,this.resolvedProperty=K,this.propertyIndex=Z}else if(K.fromArray!==void 0&&K.toArray!==void 0)Y=this.BindingType.HasFromToArray,this.resolvedProperty=K;else if(Array.isArray(K))Y=this.BindingType.EntireArray,this.resolvedProperty=K;else this.propertyName=W;this.getValue=this.GetterByBindingType[Y],this.setValue=this.SetterByBindingTypeAndVersioning[Y][H]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}}r0.Composite=lW;r0.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};r0.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};r0.prototype.GetterByBindingType=[r0.prototype._getValue_direct,r0.prototype._getValue_array,r0.prototype._getValue_arrayElement,r0.prototype._getValue_toArray];r0.prototype.SetterByBindingTypeAndVersioning=[[r0.prototype._setValue_direct,r0.prototype._setValue_direct_setNeedsUpdate,r0.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[r0.prototype._setValue_array,r0.prototype._setValue_array_setNeedsUpdate,r0.prototype._setValue_array_setMatrixWorldNeedsUpdate],[r0.prototype._setValue_arrayElement,r0.prototype._setValue_arrayElement_setNeedsUpdate,r0.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[r0.prototype._setValue_fromArray,r0.prototype._setValue_fromArray_setNeedsUpdate,r0.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var FG=new Float32Array(1);class p7{constructor(J=!0){this.autoStart=J,this.startTime=0,this.oldTime=0,this.elapsedTime=0,this.running=!1,S0("Clock: This module has been deprecated. Please use THREE.Timer instead.")}start(){this.startTime=performance.now(),this.oldTime=this.startTime,this.elapsedTime=0,this.running=!0}stop(){this.getElapsedTime(),this.running=!1,this.autoStart=!1}getElapsedTime(){return this.getDelta(),this.elapsedTime}getDelta(){let J=0;if(this.autoStart&&!this.running)return this.start(),0;if(this.running){let Q=performance.now();J=(Q-this.oldTime)/1000,this.oldTime=Q,this.elapsedTime+=J}return J}}class dW{static{this.prototype.isMatrix2=!0}constructor(J,Q,$,W){if(this.elements=[1,0,0,1],J!==void 0)this.set(J,Q,$,W)}identity(){return this.set(1,0,0,1),this}fromArray(J,Q=0){for(let $=0;$<4;$++)this.elements[$]=J[$+Q];return this}set(J,Q,$,W){let Z=this.elements;return Z[0]=J,Z[2]=Q,Z[1]=$,Z[3]=W,this}}function sQ(J,Q,$,W){let Z=AK(W);switch($){case 1021:return J*Q;case 1028:return J*Q/Z.components*Z.byteLength;case 1029:return J*Q/Z.components*Z.byteLength;case 1030:return J*Q*2/Z.components*Z.byteLength;case 1031:return J*Q*2/Z.components*Z.byteLength;case 1022:return J*Q*3/Z.components*Z.byteLength;case 1023:return J*Q*4/Z.components*Z.byteLength;case 1033:return J*Q*4/Z.components*Z.byteLength;case 33776:case 33777:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*8;case 33778:case 33779:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 35841:case 35843:return Math.max(J,16)*Math.max(Q,8)/4;case 35840:case 35842:return Math.max(J,8)*Math.max(Q,8)/2;case 36196:case 37492:case 37488:case 37489:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*8;case 37496:case 37490:case 37491:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 37808:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 37809:return Math.floor((J+4)/5)*Math.floor((Q+3)/4)*16;case 37810:return Math.floor((J+4)/5)*Math.floor((Q+4)/5)*16;case 37811:return Math.floor((J+5)/6)*Math.floor((Q+4)/5)*16;case 37812:return Math.floor((J+5)/6)*Math.floor((Q+5)/6)*16;case 37813:return Math.floor((J+7)/8)*Math.floor((Q+4)/5)*16;case 37814:return Math.floor((J+7)/8)*Math.floor((Q+5)/6)*16;case 37815:return Math.floor((J+7)/8)*Math.floor((Q+7)/8)*16;case 37816:return Math.floor((J+9)/10)*Math.floor((Q+4)/5)*16;case 37817:return Math.floor((J+9)/10)*Math.floor((Q+5)/6)*16;case 37818:return Math.floor((J+9)/10)*Math.floor((Q+7)/8)*16;case 37819:return Math.floor((J+9)/10)*Math.floor((Q+9)/10)*16;case 37820:return Math.floor((J+11)/12)*Math.floor((Q+9)/10)*16;case 37821:return Math.floor((J+11)/12)*Math.floor((Q+11)/12)*16;case 36492:case 36494:case 36495:return Math.ceil(J/4)*Math.ceil(Q/4)*16;case 36283:case 36284:return Math.ceil(J/4)*Math.ceil(Q/4)*8;case 36285:case 36286:return Math.ceil(J/4)*Math.ceil(Q/4)*16}throw Error(`Unable to determine texture byte length for ${$} format.`)}function AK(J){switch(J){case 1009:case 1010:return{byteLength:1,components:1};case 1012:case 1011:case 1016:return{byteLength:2,components:1};case 1017:case 1018:return{byteLength:2,components:4};case 1014:case 1013:case 1015:return{byteLength:4,components:1};case 35902:case 35899:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${J}.`)}if(typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));if(typeof window<"u")if(window.__THREE__)S0("WARNING: Multiple instances of Three.js being imported.");else window.__THREE__="187";function NZ(){let J=null,Q=!1,$=null,W=null;function Z(K,H){W=J.requestAnimationFrame(Z),$(K,H)}return{start:function(){if(Q===!0)return;if($===null)return;if(J===null)return;W=J.requestAnimationFrame(Z),Q=!0},stop:function(){if(J!==null)J.cancelAnimationFrame(W);Q=!1},setAnimationLoop:function(K){$=K},setContext:function(K){J=K}}}function _K(J){let Q=new WeakMap;function $(Y,X){let{array:U,usage:F}=Y,E=U.byteLength,G=J.createBuffer();J.bindBuffer(X,G),J.bufferData(X,U,F),Y.onUploadCallback();let q;if(U instanceof Float32Array)q=J.FLOAT;else if(typeof Float16Array<"u"&&U instanceof Float16Array)q=J.HALF_FLOAT;else if(U instanceof Uint16Array)if(Y.isFloat16BufferAttribute)q=J.HALF_FLOAT;else q=J.UNSIGNED_SHORT;else if(U instanceof Int16Array)q=J.SHORT;else if(U instanceof Uint32Array)q=J.UNSIGNED_INT;else if(U instanceof Int32Array)q=J.INT;else if(U instanceof Int8Array)q=J.BYTE;else if(U instanceof Uint8Array)q=J.UNSIGNED_BYTE;else if(U instanceof Uint8ClampedArray)q=J.UNSIGNED_BYTE;else throw Error("THREE.WebGLAttributes: Unsupported buffer data format: "+U);return{buffer:G,type:q,bytesPerElement:U.BYTES_PER_ELEMENT,version:Y.version,size:E}}function W(Y,X,U){let{array:F,updateRanges:E}=X;if(J.bindBuffer(U,Y),E.length===0)J.bufferSubData(U,0,F);else{E.sort((q,k)=>q.start-k.start);let G=0;for(let q=1;q<E.length;q++){let k=E[G],z=E[q];if(z.start<=k.start+k.count+1)k.count=Math.max(k.count,z.start+z.count-k.start);else++G,E[G]=z}E.length=G+1;for(let q=0,k=E.length;q<k;q++){let z=E[q];J.bufferSubData(U,z.start*F.BYTES_PER_ELEMENT,F,z.start,z.count)}X.clearUpdateRanges()}X.onUploadCallback()}function Z(Y){if(Y.isInterleavedBufferAttribute)Y=Y.data;return Q.get(Y)}function K(Y){if(Y.isInterleavedBufferAttribute)Y=Y.data;let X=Q.get(Y);if(X)J.deleteBuffer(X.buffer),Q.delete(Y)}function H(Y,X){if(Y.isInterleavedBufferAttribute)Y=Y.data;if(Y.isGLBufferAttribute){let F=Q.get(Y);if(!F||F.version<Y.version)Q.set(Y,{buffer:Y.buffer,type:Y.type,bytesPerElement:Y.elementSize,version:Y.version});return}let U=Q.get(Y);if(U===void 0)Q.set(Y,$(Y,X));else if(U.version<Y.version){if(U.size!==Y.array.byteLength)throw Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");W(U.buffer,Y,X),U.version=Y.version}}return{get:Z,remove:K,update:H}}var PK=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,CK=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,wK=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,TK=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,SK=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,jK=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,yK=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,vK=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,fK=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,hK=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,bK=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,xK=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,gK=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,pK=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,mK=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,lK=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,dK=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,uK=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,cK=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,nK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,sK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,iK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,oK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,aK=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,rK=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,tK=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,eK=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,JH=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,QH=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,$H="gl_FragColor = linearToOutputTexel( gl_FragColor );",WH=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,ZH=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,KH=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,HH=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,YH=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,XH=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,UH=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,GH=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,NH=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,EH=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,qH=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,FH=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,DH=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,OH=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,RH=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,MH=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,kH=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,LH=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,VH=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,BH=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,zH=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,IH=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,AH=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,_H=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,PH=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,CH=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,wH=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,TH=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,SH=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,jH=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,yH=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,vH=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,fH=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,hH=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,bH=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,xH=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,gH=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,pH=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,mH=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,lH=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,dH=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,uH=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,cH=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,nH=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,sH=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,iH=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,oH=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,aH=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,rH=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,tH=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,eH=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,JY=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,QY=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,$Y=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,WY=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ZY=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,KY=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,HY=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,YY=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,XY=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,UY=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,GY=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,NY=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,EY=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,qY=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,FY=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,DY=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,OY=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,RY=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,MY=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,kY=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,LY=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,VY=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,BY=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,zY=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,IY=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,AY=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,_Y=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,PY=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,CY=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,wY=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,TY=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,SY=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,jY=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,yY=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,vY=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,fY=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,hY=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,bY=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,xY=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,gY=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,pY=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,mY=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,lY=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,dY=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,uY=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,cY=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,nY=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,sY=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,iY=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,oY=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,aY=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,rY=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,tY=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,eY=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,JX=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,QX=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,$X=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,WX=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ZX=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,KX=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,p0={alphahash_fragment:PK,alphahash_pars_fragment:CK,alphamap_fragment:wK,alphamap_pars_fragment:TK,alphatest_fragment:SK,alphatest_pars_fragment:jK,aomap_fragment:yK,aomap_pars_fragment:vK,batching_pars_vertex:fK,batching_vertex:hK,begin_vertex:bK,beginnormal_vertex:xK,bsdfs:gK,iridescence_fragment:pK,bumpmap_pars_fragment:mK,clipping_planes_fragment:lK,clipping_planes_pars_fragment:dK,clipping_planes_pars_vertex:uK,clipping_planes_vertex:cK,color_fragment:nK,color_pars_fragment:sK,color_pars_vertex:iK,color_vertex:oK,common:aK,defaultnormal_vertex:rK,displacementmap_pars_vertex:tK,displacementmap_vertex:eK,emissivemap_fragment:JH,emissivemap_pars_fragment:QH,colorspace_fragment:$H,colorspace_pars_fragment:WH,envmap_fragment:ZH,envmap_common_pars_fragment:KH,envmap_pars_fragment:HH,envmap_pars_vertex:YH,envmap_physical_pars_fragment:MH,envmap_vertex:XH,fog_vertex:UH,fog_pars_vertex:GH,fog_fragment:NH,fog_pars_fragment:EH,gradientmap_pars_fragment:qH,lightmap_pars_fragment:FH,lights_lambert_fragment:DH,lights_lambert_pars_fragment:OH,lights_pars_begin:RH,lights_toon_fragment:kH,lights_toon_pars_fragment:LH,lights_phong_fragment:VH,lights_phong_pars_fragment:BH,lights_physical_fragment:zH,lights_physical_pars_fragment:IH,lights_fragment_begin:AH,lights_fragment_maps:_H,lights_fragment_end:PH,lightprobes_pars_fragment:CH,logdepthbuf_fragment:wH,logdepthbuf_pars_fragment:TH,logdepthbuf_pars_vertex:SH,logdepthbuf_vertex:jH,map_fragment:yH,map_pars_fragment:vH,map_particle_fragment:fH,map_particle_pars_fragment:hH,metalnessmap_fragment:bH,metalnessmap_pars_fragment:xH,morphinstance_vertex:gH,morphcolor_vertex:pH,morphnormal_vertex:mH,morphtarget_pars_vertex:lH,morphtarget_vertex:dH,normal_fragment_begin:uH,normal_fragment_maps:cH,normal_pars_fragment:nH,normal_pars_vertex:sH,normal_vertex:iH,normalmap_pars_fragment:oH,clearcoat_normal_fragment_begin:aH,clearcoat_normal_fragment_maps:rH,clearcoat_pars_fragment:tH,iridescence_pars_fragment:eH,opaque_fragment:JY,packing:QY,premultiplied_alpha_fragment:$Y,project_vertex:WY,dithering_fragment:ZY,dithering_pars_fragment:KY,roughnessmap_fragment:HY,roughnessmap_pars_fragment:YY,shadowmap_pars_fragment:XY,shadowmap_pars_vertex:UY,shadowmap_vertex:GY,shadowmask_pars_fragment:NY,skinbase_vertex:EY,skinning_pars_vertex:qY,skinning_vertex:FY,skinnormal_vertex:DY,specularmap_fragment:OY,specularmap_pars_fragment:RY,tonemapping_fragment:MY,tonemapping_pars_fragment:kY,transmission_fragment:LY,transmission_pars_fragment:VY,uv_pars_fragment:BY,uv_pars_vertex:zY,uv_vertex:IY,worldpos_vertex:AY,background_vert:_Y,background_frag:PY,backgroundCube_vert:CY,backgroundCube_frag:wY,cube_vert:TY,cube_frag:SY,depth_vert:jY,depth_frag:yY,distance_vert:vY,distance_frag:fY,equirect_vert:hY,equirect_frag:bY,linedashed_vert:xY,linedashed_frag:gY,meshbasic_vert:pY,meshbasic_frag:mY,meshlambert_vert:lY,meshlambert_frag:dY,meshmatcap_vert:uY,meshmatcap_frag:cY,meshnormal_vert:nY,meshnormal_frag:sY,meshphong_vert:iY,meshphong_frag:oY,meshphysical_vert:aY,meshphysical_frag:rY,meshtoon_vert:tY,meshtoon_frag:eY,points_vert:JX,points_frag:QX,shadow_vert:$X,shadow_frag:WX,sprite_vert:ZX,sprite_frag:KX},q0={common:{diffuse:{value:new m0(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new f0},alphaMap:{value:null},alphaMapTransform:{value:new f0},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new f0}},envmap:{envMap:{value:null},envMapRotation:{value:new f0},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:0.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new f0}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new f0}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new f0},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new f0},normalScale:{value:new a0(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new f0},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new f0}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new f0}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new f0}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:0.00025},fogNear:{value:1},fogFar:{value:2000},fogColor:{value:new m0(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new m0(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new f0},alphaTest:{value:0},uvTransform:{value:new f0}},sprite:{diffuse:{value:new m0(16777215)},opacity:{value:1},center:{value:new a0(0.5,0.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new f0},alphaMap:{value:null},alphaMapTransform:{value:new f0},alphaTest:{value:0}}},$9={basic:{uniforms:CJ([q0.common,q0.specularmap,q0.envmap,q0.aomap,q0.lightmap,q0.fog]),vertexShader:p0.meshbasic_vert,fragmentShader:p0.meshbasic_frag},lambert:{uniforms:CJ([q0.common,q0.specularmap,q0.envmap,q0.aomap,q0.lightmap,q0.emissivemap,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.fog,q0.lights,{emissive:{value:new m0(0)},envMapIntensity:{value:1}}]),vertexShader:p0.meshlambert_vert,fragmentShader:p0.meshlambert_frag},phong:{uniforms:CJ([q0.common,q0.specularmap,q0.envmap,q0.aomap,q0.lightmap,q0.emissivemap,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.fog,q0.lights,{emissive:{value:new m0(0)},specular:{value:new m0(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:p0.meshphong_vert,fragmentShader:p0.meshphong_frag},standard:{uniforms:CJ([q0.common,q0.envmap,q0.aomap,q0.lightmap,q0.emissivemap,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.roughnessmap,q0.metalnessmap,q0.fog,q0.lights,{emissive:{value:new m0(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:p0.meshphysical_vert,fragmentShader:p0.meshphysical_frag},toon:{uniforms:CJ([q0.common,q0.aomap,q0.lightmap,q0.emissivemap,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.gradientmap,q0.fog,q0.lights,{emissive:{value:new m0(0)}}]),vertexShader:p0.meshtoon_vert,fragmentShader:p0.meshtoon_frag},matcap:{uniforms:CJ([q0.common,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.fog,{matcap:{value:null}}]),vertexShader:p0.meshmatcap_vert,fragmentShader:p0.meshmatcap_frag},points:{uniforms:CJ([q0.points,q0.fog]),vertexShader:p0.points_vert,fragmentShader:p0.points_frag},dashed:{uniforms:CJ([q0.common,q0.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:p0.linedashed_vert,fragmentShader:p0.linedashed_frag},depth:{uniforms:CJ([q0.common,q0.displacementmap]),vertexShader:p0.depth_vert,fragmentShader:p0.depth_frag},normal:{uniforms:CJ([q0.common,q0.bumpmap,q0.normalmap,q0.displacementmap,{opacity:{value:1}}]),vertexShader:p0.meshnormal_vert,fragmentShader:p0.meshnormal_frag},sprite:{uniforms:CJ([q0.sprite,q0.fog]),vertexShader:p0.sprite_vert,fragmentShader:p0.sprite_frag},background:{uniforms:{uvTransform:{value:new f0},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:p0.background_vert,fragmentShader:p0.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new f0}},vertexShader:p0.backgroundCube_vert,fragmentShader:p0.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:p0.cube_vert,fragmentShader:p0.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:p0.equirect_vert,fragmentShader:p0.equirect_frag},distance:{uniforms:CJ([q0.common,q0.displacementmap,{referencePosition:{value:new x},nearDistance:{value:1},farDistance:{value:1000}}]),vertexShader:p0.distance_vert,fragmentShader:p0.distance_frag},shadow:{uniforms:CJ([q0.lights,q0.fog,{color:{value:new m0(0)},opacity:{value:1}}]),vertexShader:p0.shadow_vert,fragmentShader:p0.shadow_frag}};$9.physical={uniforms:CJ([$9.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new f0},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new f0},clearcoatNormalScale:{value:new a0(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new f0},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new f0},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new f0},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new f0},sheen:{value:0},sheenColor:{value:new m0(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new f0},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new f0},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new f0},transmissionSamplerSize:{value:new a0},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new f0},attenuationDistance:{value:0},attenuationColor:{value:new m0(0)},specularColor:{value:new m0(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new f0},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new f0},anisotropyVector:{value:new a0},anisotropyMap:{value:null},anisotropyMapTransform:{value:new f0}}]),vertexShader:p0.meshphysical_vert,fragmentShader:p0.meshphysical_frag};var m7={r:0,b:0,g:0},HX=new KJ,EZ=new f0;EZ.set(-1,0,0,0,1,0,0,0,1);function YX(J,Q,$,W,Z,K){let H=new m0(0),Y=Z===!0?0:1,X,U,F=null,E=0,G=null;function q(I){let _=I.isScene===!0?I.background:null;if(_&&_.isTexture){let B=I.backgroundBlurriness>0;_=Q.get(_,B)}return _}function k(I){let _=!1,B=q(I);if(B===null)N(H,Y);else if(B&&B.isColor)N(B,1),_=!0;let A=J.xr.getEnvironmentBlendMode();if(A==="additive")$.buffers.color.setClear(0,0,0,1,K);else if(A==="alpha-blend")$.buffers.color.setClear(0,0,0,0,K);if(J.autoClear||_)$.buffers.depth.setTest(!0),$.buffers.depth.setMask(!0),$.buffers.color.setMask(!0),J.clear(J.autoClearColor,J.autoClearDepth,J.autoClearStencil)}function z(I,_){let B=q(_);if(B&&B.isCubeTexture){if(U===void 0)U=new D9(new O8(1,1,1),new O9({name:"BackgroundCubeMaterial",uniforms:d9($9.backgroundCube.uniforms),vertexShader:$9.backgroundCube.vertexShader,fragmentShader:$9.backgroundCube.fragmentShader,side:jJ,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),U.geometry.deleteAttribute("normal"),U.geometry.deleteAttribute("uv"),U.onBeforeRender=function(A,T,O){this.matrixWorld.copyPosition(O.matrixWorld)},Object.defineProperty(U.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),W.update(U);if(U.material.uniforms.envMap.value=B,U.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,U.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,U.material.uniforms.backgroundRotation.value.setFromMatrix4(HX.makeRotationFromEuler(_.backgroundRotation)).transpose(),B.isRenderTargetTexture===!1)U.material.uniforms.backgroundRotation.value.premultiply(EZ);if(U.material.toneMapped=u0.getTransfer(B.colorSpace)!==QJ,F!==B||E!==B.version||G!==J.toneMapping)U.material.needsUpdate=!0,F=B,E=B.version,G=J.toneMapping;U.layers.enableAll(),I.unshift(U,U.geometry,U.material,0,0,null)}else if(B&&B.isTexture){if(X===void 0)X=new D9(new b8(2,2),new O9({name:"BackgroundMaterial",uniforms:d9($9.background.uniforms),vertexShader:$9.background.vertexShader,fragmentShader:$9.background.fragmentShader,side:N8,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),X.geometry.deleteAttribute("normal"),Object.defineProperty(X.material,"map",{get:function(){return this.uniforms.t2D.value}}),W.update(X);if(X.material.uniforms.t2D.value=B,X.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,X.material.toneMapped=u0.getTransfer(B.colorSpace)!==QJ,B.matrixAutoUpdate===!0)B.updateMatrix();if(X.material.uniforms.uvTransform.value.copy(B.matrix),F!==B||E!==B.version||G!==J.toneMapping)X.material.needsUpdate=!0,F=B,E=B.version,G=J.toneMapping;X.layers.enableAll(),I.unshift(X,X.geometry,X.material,0,0,null)}}function N(I,_){I.getRGB(m7,wQ(J)),$.buffers.color.setClear(m7.r,m7.g,m7.b,_,K)}function D(){if(U!==void 0)U.geometry.dispose(),U.material.dispose(),U=void 0;if(X!==void 0)X.geometry.dispose(),X.material.dispose(),X=void 0}return{getClearColor:function(){return H},setClearColor:function(I,_=1){H.set(I),Y=_,N(H,Y)},getClearAlpha:function(){return Y},setClearAlpha:function(I){Y=I,N(H,Y)},render:k,addToRenderList:z,dispose:D}}function XX(J,Q){let $=J.getParameter(J.MAX_VERTEX_ATTRIBS),W={},Z=G(null),K=Z,H=!1;function Y(S,p,t,P,c){let o=!1,v=E(S,P,t,p);if(K!==v)K=v,U(K.object);if(o=q(S,P,t,c),o)k(S,P,t,c);if(c!==null)Q.update(c,J.ELEMENT_ARRAY_BUFFER);if(o||H){if(H=!1,B(S,p,t,P),c!==null)J.bindBuffer(J.ELEMENT_ARRAY_BUFFER,Q.get(c).buffer)}}function X(){return J.createVertexArray()}function U(S){return J.bindVertexArray(S)}function F(S){return J.deleteVertexArray(S)}function E(S,p,t,P){let c=P.wireframe===!0,o=W[p.id];if(o===void 0)o={},W[p.id]=o;let v=S.isInstancedMesh===!0?S.id:0,Z0=o[v];if(Z0===void 0)Z0={},o[v]=Z0;let u=Z0[t.id];if(u===void 0)u={},Z0[t.id]=u;let a=u[c];if(a===void 0)a=G(X()),u[c]=a;return a}function G(S){let p=[],t=[],P=[];for(let c=0;c<$;c++)p[c]=0,t[c]=0,P[c]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:p,enabledAttributes:t,attributeDivisors:P,object:S,attributes:{},index:null}}function q(S,p,t,P){let c=K.attributes,o=p.attributes,v=0,Z0=t.getAttributes();for(let u in Z0)if(Z0[u].location>=0){let Q0=c[u],L0=o[u];if(L0===void 0){if(u==="instanceMatrix"&&S.instanceMatrix)L0=S.instanceMatrix;if(u==="instanceColor"&&S.instanceColor)L0=S.instanceColor}if(Q0===void 0)return!0;if(Q0.attribute!==L0)return!0;if(L0&&Q0.data!==L0.data)return!0;v++}if(K.attributesNum!==v)return!0;if(K.index!==P)return!0;return!1}function k(S,p,t,P){let c={},o=p.attributes,v=0,Z0=t.getAttributes();for(let u in Z0)if(Z0[u].location>=0){let Q0=o[u];if(Q0===void 0){if(u==="instanceMatrix"&&S.instanceMatrix)Q0=S.instanceMatrix;if(u==="instanceColor"&&S.instanceColor)Q0=S.instanceColor}let L0={};if(L0.attribute=Q0,Q0&&Q0.data)L0.data=Q0.data;c[u]=L0,v++}K.attributes=c,K.attributesNum=v,K.index=P}function z(){let S=K.newAttributes;for(let p=0,t=S.length;p<t;p++)S[p]=0}function N(S){D(S,0)}function D(S,p){let{newAttributes:t,enabledAttributes:P,attributeDivisors:c}=K;if(t[S]=1,P[S]===0)J.enableVertexAttribArray(S),P[S]=1;if(c[S]!==p)J.vertexAttribDivisor(S,p),c[S]=p}function I(){let{newAttributes:S,enabledAttributes:p}=K;for(let t=0,P=p.length;t<P;t++)if(p[t]!==S[t])J.disableVertexAttribArray(t),p[t]=0}function _(S,p,t,P,c,o,v){if(v===!0)J.vertexAttribIPointer(S,p,t,c,o);else J.vertexAttribPointer(S,p,t,P,c,o)}function B(S,p,t,P){z();let c=P.attributes,o=t.getAttributes(),v=p.defaultAttributeValues;for(let Z0 in o){let u=o[Z0];if(u.location>=0){let a=c[Z0];if(a===void 0){if(Z0==="instanceMatrix"&&S.instanceMatrix)a=S.instanceMatrix;if(Z0==="instanceColor"&&S.instanceColor)a=S.instanceColor}if(a!==void 0){let{normalized:Q0,itemSize:L0}=a,i=Q.get(a);if(i===void 0)continue;let{buffer:J0,type:R0,bytesPerElement:P0}=i,w0=R0===J.INT||R0===J.UNSIGNED_INT||a.gpuType===S6;if(a.isInterleavedBufferAttribute){let k0=a.data,N0=k0.isInterleavedBuffer===!0?k0.stride:k0.itemSize,M0=a.offset;if(k0.isInstancedInterleavedBuffer||k0.isInstancedBufferAttribute){for(let B0=0;B0<u.locationSize;B0++)D(u.location+B0,k0.meshPerAttribute);if(S.isInstancedMesh!==!0&&P._maxInstanceCount===void 0)P._maxInstanceCount=k0.meshPerAttribute*k0.count}else for(let B0=0;B0<u.locationSize;B0++)N(u.location+B0);J.bindBuffer(J.ARRAY_BUFFER,J0);for(let B0=0;B0<u.locationSize;B0++)_(u.location+B0,L0/u.locationSize,R0,Q0,N0*P0,(M0+L0/u.locationSize*B0)*P0,w0)}else{if(a.isInstancedBufferAttribute){for(let k0=0;k0<u.locationSize;k0++)D(u.location+k0,a.meshPerAttribute);if(S.isInstancedMesh!==!0&&P._maxInstanceCount===void 0)P._maxInstanceCount=a.meshPerAttribute*a.count}else for(let k0=0;k0<u.locationSize;k0++)N(u.location+k0);J.bindBuffer(J.ARRAY_BUFFER,J0);for(let k0=0;k0<u.locationSize;k0++)_(u.location+k0,L0/u.locationSize,R0,Q0,L0*P0,L0/u.locationSize*k0*P0,w0)}}else if(v!==void 0){let Q0=v[Z0];if(Q0!==void 0)switch(Q0.length){case 2:J.vertexAttrib2fv(u.location,Q0);break;case 3:J.vertexAttrib3fv(u.location,Q0);break;case 4:J.vertexAttrib4fv(u.location,Q0);break;default:J.vertexAttrib1fv(u.location,Q0)}}}}I()}function A(){y();for(let S in W){let p=W[S];for(let t in p){let P=p[t];for(let c in P){let o=P[c];for(let v in o)F(o[v].object),delete o[v];delete P[c]}}delete W[S]}}function T(S){if(W[S.id]===void 0)return;let p=W[S.id];for(let t in p){let P=p[t];for(let c in P){let o=P[c];for(let v in o)F(o[v].object),delete o[v];delete P[c]}}delete W[S.id]}function O(S){for(let p in W){let t=W[p];for(let P in t){let c=t[P];if(c[S.id]===void 0)continue;let o=c[S.id];for(let v in o)F(o[v].object),delete o[v];delete c[S.id]}}}function L(S){for(let p in W){let t=W[p],P=S.isInstancedMesh===!0?S.id:0,c=t[P];if(c===void 0)continue;for(let o in c){let v=c[o];for(let Z0 in v)F(v[Z0].object),delete v[Z0];delete c[o]}if(delete t[P],Object.keys(t).length===0)delete W[p]}}function y(){if(m(),H=!0,K===Z)return;K=Z,U(K.object)}function m(){Z.geometry=null,Z.program=null,Z.wireframe=!1}return{setup:Y,reset:y,resetDefaultState:m,dispose:A,releaseStatesOfGeometry:T,releaseStatesOfObject:L,releaseStatesOfProgram:O,initAttributes:z,enableAttribute:N,disableUnusedAttributes:I}}function UX(J,Q,$){let W;function Z(X){W=X}function K(X,U){J.drawArrays(W,X,U),$.update(U,W,1)}function H(X,U,F){if(F===0)return;J.drawArraysInstanced(W,X,U,F),$.update(U,W,F)}function Y(X,U,F){if(F===0)return;Q.get("WEBGL_multi_draw").multiDrawArraysWEBGL(W,X,0,U,0,F);let G=0;for(let q=0;q<F;q++)G+=U[q];$.update(G,W,1)}this.setMode=Z,this.render=K,this.renderInstances=H,this.renderMultiDraw=Y}function GX(J,Q,$,W){let Z;function K(){if(Z!==void 0)return Z;if(Q.has("EXT_texture_filter_anisotropic")===!0){let O=Q.get("EXT_texture_filter_anisotropic");Z=J.getParameter(O.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else Z=0;return Z}function H(O){if(O!==E9&&W.convert(O)!==J.getParameter(J.IMPLEMENTATION_COLOR_READ_FORMAT))return!1;return!0}function Y(O){let L=O===J9&&(Q.has("EXT_color_buffer_half_float")||Q.has("EXT_color_buffer_float"));if(O!==oJ&&O!==N9&&!L&&W.convert(O)!==J.getParameter(J.IMPLEMENTATION_COLOR_READ_TYPE))return!1;return!0}function X(O){if(O==="highp"){if(J.getShaderPrecisionFormat(J.VERTEX_SHADER,J.HIGH_FLOAT).precision>0&&J.getShaderPrecisionFormat(J.FRAGMENT_SHADER,J.HIGH_FLOAT).precision>0)return"highp";O="mediump"}if(O==="mediump"){if(J.getShaderPrecisionFormat(J.VERTEX_SHADER,J.MEDIUM_FLOAT).precision>0&&J.getShaderPrecisionFormat(J.FRAGMENT_SHADER,J.MEDIUM_FLOAT).precision>0)return"mediump"}return"lowp"}let U=$.precision!==void 0?$.precision:"highp",F=X(U);if(F!==U)S0("WebGLRenderer:",U,"not supported, using",F,"instead."),U=F;let E=$.reversedDepthBuffer===!0&&Q.has("EXT_clip_control"),G=$.logarithmicDepthBuffer===!0&&E===!1;if($.reversedDepthBuffer===!0&&E===!1)S0("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.");if($.logarithmicDepthBuffer===!0&&E===!0)S0("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let q=J.getParameter(J.MAX_TEXTURE_IMAGE_UNITS),k=J.getParameter(J.MAX_VERTEX_TEXTURE_IMAGE_UNITS),z=J.getParameter(J.MAX_TEXTURE_SIZE),N=J.getParameter(J.MAX_CUBE_MAP_TEXTURE_SIZE),D=J.getParameter(J.MAX_VERTEX_ATTRIBS),I=J.getParameter(J.MAX_VERTEX_UNIFORM_VECTORS),_=J.getParameter(J.MAX_VARYING_VECTORS),B=J.getParameter(J.MAX_FRAGMENT_UNIFORM_VECTORS),A=J.getParameter(J.MAX_SAMPLES),T=J.getParameter(J.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:K,getMaxPrecision:X,textureFormatReadable:H,textureTypeReadable:Y,precision:U,logarithmicDepthBuffer:G,reversedDepthBuffer:E,maxTextures:q,maxVertexTextures:k,maxTextureSize:z,maxCubemapSize:N,maxAttributes:D,maxVertexUniforms:I,maxVaryings:_,maxFragmentUniforms:B,maxSamples:A,samples:T}}function NX(J){let Q=this,$=null,W=0,Z=!1,K=!1,H=new rJ,Y=new f0,X={value:null,needsUpdate:!1};this.uniform=X,this.numPlanes=0,this.numIntersection=0,this.init=function(E,G){let q=E.length!==0||G||W!==0||Z;return Z=G,W=E.length,q},this.beginShadows=function(){K=!0,F(null)},this.endShadows=function(){K=!1},this.setGlobalState=function(E,G){$=F(E,G,0)},this.setState=function(E,G,q){let{clippingPlanes:k,clipIntersection:z,clipShadows:N}=E,D=J.get(E);if(!Z||k===null||k.length===0||K&&!N)if(K)F(null);else U();else{let I=K?0:W,_=I*4,B=D.clippingState||null;X.value=B,B=F(k,G,_,q);for(let A=0;A!==_;++A)B[A]=$[A];D.clippingState=B,this.numIntersection=z?this.numPlanes:0,this.numPlanes+=I}};function U(){if(X.value!==$)X.value=$,X.needsUpdate=W>0;Q.numPlanes=W,Q.numIntersection=0}function F(E,G,q,k){let z=E!==null?E.length:0,N=null;if(z!==0){if(N=X.value,k!==!0||N===null){let D=q+z*4,I=G.matrixWorldInverse;if(Y.getNormalMatrix(I),N===null||N.length<D)N=new Float32Array(D);for(let _=0,B=q;_!==z;++_,B+=4)H.copy(E[_]).applyMatrix4(I,Y),H.normal.toArray(N,B),N[B+3]=H.constant}X.value=N,X.needsUpdate=!0}return Q.numPlanes=z,Q.numIntersection=0,N}}class u7 extends mJ{constructor(J=1,Q={}){super(J,J,Q);this.isWebGLCubeRenderTarget=!0;let $={width:J,height:J,depth:1},W=[$,$,$,$,$,$];this.texture=new f7(W),this._setTextureOptions(Q),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(J,Q){this.texture.type=Q.type,this.texture.colorSpace=Q.colorSpace,this.texture.generateMipmaps=Q.generateMipmaps,this.texture.minFilter=Q.minFilter,this.texture.magFilter=Q.magFilter;let $={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},W=new O8(5,5,5),Z=new O9({name:"CubemapFromEquirect",uniforms:d9($.uniforms),vertexShader:$.vertexShader,fragmentShader:$.fragmentShader,side:jJ,blending:b9});Z.uniforms.tEquirect.value=Q;let K=new D9(W,Z),H=Q.minFilter;if(Q.minFilter===A9)Q.minFilter=pJ;return new x8(1,10,this).update(J,K),Q.minFilter=H,K.geometry.dispose(),K.material.dispose(),this}clear(J,Q=!0,$=!0,W=!0){let Z=J.getRenderTarget();for(let K=0;K<6;K++)J.setRenderTarget(this,K),J.clear(Q,$,W);J.setRenderTarget(Z)}}var uW=256,EX=3,qX=20,qZ=256,FZ=16,FX=3,DX=new x,OX=new m0;class d7{constructor(J){this._renderer=J,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new x8(1,10,null),this._boxMesh=new D9(new O8(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(J,Q=0,$=0.1,W=100,Z={}){let{size:K=256,position:H=DX}=Z,Y=this._renderer;this._setSize(K);let X=this._allocateTarget(),U=this._getSourceTarget(!0);if(Q>0)U.texture.mipmapsAutoUpdate=!1;let{autoClear:F,autoClearColor:E,autoClearDepth:G,autoClearStencil:q}=Y,k=J.background;if(Y.autoClear=!0,Y.autoClearColor=!0,Y.autoClearDepth=!0,Y.autoClearStencil=!0,k===null)J.background=Y.getClearColor(OX);let z=new x8($,W,U);if(z.position.copy(H),z.update(Y,J),Y.autoClear=F,Y.autoClearColor=E,Y.autoClearDepth=G,Y.autoClearStencil=q,J.background=k,Q>0)U.texture.mipmapsAutoUpdate=!0,this._blur(X,Q);return this._applyPMREM(X),X}fromEquirectangular(J,Q=null){return this._fromTexture(J,Q)}fromCubemap(J,Q=null){return this._fromTexture(J,Q)}compileCubemapShader(){if(this._cubemapMaterial===null)this._cubemapMaterial=sW(),this._compileMaterial(this._cubemapMaterial)}compileEquirectangularShader(){if(this._equirectMaterial===null)this._equirectMaterial=nW(),this._compileMaterial(this._equirectMaterial)}dispose(){if(this._sourceTarget!==null)this._sourceTarget.dispose();if(this._cubemapMaterial!==null)this._cubemapMaterial.dispose();if(this._equirectMaterial!==null)this._equirectMaterial.dispose();if(this._blurMaterial!==null)this._blurMaterial.dispose();if(this._ggxMaterial!==null)this._ggxMaterial.dispose();if(this._integrationMaterial!==null)this._integrationMaterial.dispose();this._boxMesh.geometry.dispose()}static lodToRoughness(J,Q){return Q>0?1-Math.sqrt(1-J/Q):0}_setSize(J){this._cubeSize=Math.max(uW,bW(J))}_fromTexture(J,Q){if(J.mapping===C8||J.mapping===q8)this._setSize(J.image.length===0?uW:J.image[0].width||J.image[0].image.width);else this._setSize(J.image.width/4);let $=Q||this._allocateTarget();return this._textureToCubemap(J),this._applyPMREM($),$}_allocateTarget(){let J=this._cubeSize,Q=cW(J,!1,!1),$=Math.log2(J)-EX;for(let W=0;W<=$;W++)Q.texture.mipmaps.push({width:J>>W,height:J>>W});return Q.texture.name="PMREM",Q.texture.isPMREMTexture=!0,Q}_getSourceTarget(J=!1){let Q=this._cubeSize,$=this._sourceTarget;if($===null||$.width!==Q||J&&$.depthBuffer===!1){if($!==null)$.dispose();this._sourceTarget=cW(Q,!0,J)}return this._sourceTarget}_compileMaterial(J){this._boxMesh.material=J,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(J,Q,$){let W=this._boxMesh,Z=this._cubeCamera;W.material=$,Z.renderTarget=J,Z.activeMipmapLevel=Q;let K=J.width>>Q;J.viewport.set(0,0,K,K),Z.update(this._renderer,W),J.viewport.set(0,0,J.width,J.height)}_textureToCubemap(J){let Q;if(J.mapping===C8||J.mapping===q8){if(this._cubemapMaterial===null)this._cubemapMaterial=sW();Q=this._cubemapMaterial,Q.uniforms.flipEnvMap.value=J.isRenderTargetTexture===!1?-1:1}else{if(this._equirectMaterial===null)this._equirectMaterial=nW();Q=this._equirectMaterial}Q.uniforms.envMap.value=J,this._renderCube(this._getSourceTarget(),0,Q)}_applyPMREM(J){if(this._ggxMaterial===null)this._ggxMaterial=RX(),this._integrationMaterial=MX();let Q=this._cubeSize,$=J.texture.mipmaps.length-1,W=this._ggxMaterial.uniforms;W.envMap.value=this._sourceTarget.texture;let Z=this._integrationMaterial.uniforms;Z.envMap.value=this._sourceTarget.texture,Z.sourceLod.value=Math.log2(Q/FZ);for(let K=0;K<=$;K++){let H=d7.lodToRoughness(K,$);if(K>$-FX)Z.roughness.value=H,this._renderCube(J,K,this._integrationMaterial);else{let Y=H>0?Math.log2(Q)+0.5*Math.log2(6/(qZ*Math.pow(H,4)))+0.5:0;W.roughness.value=H,W.lodBias.value=Y,this._renderCube(J,K,this._ggxMaterial)}}}_blur(J,Q){if(this._blurMaterial===null)this._blurMaterial=kX();let $=this._blurMaterial,W=$.uniforms,Z=this._sourceTarget;W.sigma.value=Math.min(Q,Math.PI)/Math.SQRT2,W.envMap.value=Z.texture,this._renderCube(J,0,$),W.envMap.value=J.texture,this._renderCube(Z,0,$)}}function cW(J,Q,$){return new u7(J,{minFilter:A9,generateMipmaps:Q,type:J9,colorSpace:FQ,depthBuffer:$})}function l8(J,Q,$){return new O9({name:J,uniforms:Q,vertexShader:p0.cube_vert,fragmentShader:$,side:jJ,blending:b9,depthTest:!1,depthWrite:!1})}function RX(){return l8("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${qZ}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function MX(){return l8("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:FZ}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function kX(){return l8("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${qX}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function nW(){return l8("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function sW(){return l8("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function LX(J){let Q=new WeakMap,$=new WeakMap,W=null;function Z(G,q=!1){if(G===null||G===void 0)return null;if(q)return H(G);return K(G)}function K(G){if(G&&G.isTexture){let q=G.mapping;if(q===M7||q===k7)if(Q.has(G)){let k=Q.get(G).texture;return Y(k,G.mapping)}else{let k=G.image;if(k&&k.height>0){let z=new u7(k.height);return z.fromEquirectangularTexture(J,G),Q.set(G,z),G.addEventListener("dispose",U),Y(z.texture,G.mapping)}else return null}}return G}function H(G){if(G&&G.isTexture&&G.isPMREMTexture!==!0){let q=G.mapping,k=q===M7||q===k7,z=q===C8||q===q8;if(k||z){let N=$.get(G),D=N!==void 0?N.texture.pmremVersion:0;if(G.isRenderTargetTexture&&G.pmremVersion!==D){if(W===null)W=new d7(J);return N=k?W.fromEquirectangular(G,N):W.fromCubemap(G,N),N.texture.pmremVersion=G.pmremVersion,$.set(G,N),N.texture}else if(N!==void 0)return N.texture;else{let I=G.image;if(k&&I&&I.height>0||z&&I&&X(I)){if(W===null)W=new d7(J);return N=k?W.fromEquirectangular(G):W.fromCubemap(G),N.texture.pmremVersion=G.pmremVersion,$.set(G,N),G.addEventListener("dispose",F),N.texture}else return null}}}return G}function Y(G,q){if(q===M7)G.mapping=C8;else if(q===k7)G.mapping=q8;return G}function X(G){let q=0,k=6;for(let z=0;z<k;z++)if(G[z]!==void 0)q++;return q===k}function U(G){let q=G.target;q.removeEventListener("dispose",U);let k=Q.get(q);if(k!==void 0)Q.delete(q),k.dispose()}function F(G){let q=G.target;q.removeEventListener("dispose",F);let k=$.get(q);if(k!==void 0)$.delete(q),k.dispose()}function E(){if(Q=new WeakMap,$=new WeakMap,W!==null)W.dispose(),W=null}return{get:Z,dispose:E}}function VX(J){let Q={};function $(W){if(Q[W]!==void 0)return Q[W];let Z=J.getExtension(W);return Q[W]=Z,Z}return{has:function(W){return $(W)!==null},init:function(){$("EXT_color_buffer_float"),$("WEBGL_clip_cull_distance"),$("OES_texture_float_linear"),$("EXT_color_buffer_half_float"),$("WEBGL_multisampled_render_to_texture"),$("WEBGL_render_shared_exponent")},get:function(W){let Z=$(W);if(Z===null)I8("WebGLRenderer: "+W+" extension not supported.");return Z}}}function BX(J,Q,$,W){let Z={},K=new WeakMap,H=new FinalizationRegistry((k)=>delete Z[k]);function Y(k){X(k.target)}function X(k){if(k.index!==null)Q.remove(k.index);for(let N in k.attributes)Q.remove(k.attributes[N]);k.removeEventListener("dispose",Y),delete Z[k.id],H.unregister(k);let z=K.get(k);if(z)Q.remove(z),K.delete(k);if(W.releaseStatesOfGeometry(k),k.isInstancedBufferGeometry===!0)delete k._maxInstanceCount;$.memory.geometries--}function U(k,z){if(Z[z.id]!==void 0)return z;return z.addEventListener("dispose",Y),Z[z.id]=new WeakRef(z),H.register(z,z.id,z),$.memory.geometries++,z}function F(k){let z=k.attributes;for(let N in z)Q.update(z[N],J.ARRAY_BUFFER)}function E(k){let z=k.index,N=k.attributes.position,D=0;if(N===void 0)return;let I=z!==null?z.array.length:N.array.length/3-1,B=new(N.count>=65535?j7:S7)(Math.ceil(I/3)*6,1),A=B.array;if(z!==null){let O=z.array;D=z.version;for(let L=0,y=0;L<I;L+=3){let m=O[L+0],S=O[L+1],p=O[L+2];A[y++]=m,A[y++]=S,A[y++]=S,A[y++]=p,A[y++]=p,A[y++]=m}}else{D=N.version;for(let O=0,L=0;O<I;O+=3){let y=O+0,m=O+1,S=O+2;A[L++]=y,A[L++]=m,A[L++]=m,A[L++]=S,A[L++]=S,A[L++]=y}}B.version=D;let T=K.get(k);if(T)Q.remove(T);K.set(k,B)}function G(k){let z=K.get(k);if(z){let N=k.index;if(N!==null){if(z.version<N.version)E(k)}}else E(k);return K.get(k)}function q(){for(let k in Z){let z=Z[k].deref();if(z!==void 0)X(z)}}return{get:U,update:F,getWireframeAttribute:G,dispose:q}}function zX(J,Q,$){let W;function Z(E){W=E}let K,H;function Y(E){K=E.type,H=E.bytesPerElement}function X(E,G){J.drawElements(W,G,K,E*H),$.update(G,W,1)}function U(E,G,q){if(q===0)return;J.drawElementsInstanced(W,G,K,E*H,q),$.update(G,W,q)}function F(E,G,q){if(q===0)return;Q.get("WEBGL_multi_draw").multiDrawElementsWEBGL(W,G,0,K,E,0,q);let z=0;for(let N=0;N<q;N++)z+=G[N];$.update(z,W,1)}this.setMode=Z,this.setIndex=Y,this.render=X,this.renderInstances=U,this.renderMultiDraw=F}function IX(J){let Q={geometries:0,textures:0},$={frame:0,calls:0,triangles:0,points:0,lines:0};function W(K,H,Y){switch($.calls++,H){case J.TRIANGLES:$.triangles+=Y*(K/3);break;case J.LINES:$.lines+=Y*(K/2);break;case J.LINE_STRIP:$.lines+=Y*(K-1);break;case J.LINE_LOOP:$.lines+=Y*K;break;case J.POINTS:$.points+=Y*K;break;default:v0("WebGLInfo: Unknown draw mode:",H);break}}function Z(){$.calls=0,$.triangles=0,$.points=0,$.lines=0}return{memory:Q,render:$,programs:null,autoReset:!0,reset:Z,update:W}}function AX(J,Q,$){let W=new WeakMap,Z=new XJ;function K(H,Y,X){let U=H.morphTargetInfluences,F=Y.morphAttributes.position||Y.morphAttributes.normal||Y.morphAttributes.color,E=F!==void 0?F.length:0,G=W.get(Y);if(G===void 0||G.count!==E){let y=function(){O.dispose(),W.delete(Y),Y.removeEventListener("dispose",y)};if(G!==void 0)G.texture.dispose();let q=Y.morphAttributes.position!==void 0,k=Y.morphAttributes.normal!==void 0,z=Y.morphAttributes.color!==void 0,N=Y.morphAttributes.position||[],D=Y.morphAttributes.normal||[],I=Y.morphAttributes.color||[],_=0;if(q===!0)_=1;if(k===!0)_=2;if(z===!0)_=3;let B=Y.attributes.position.count*_,A=1;if(B>Q.maxTextureSize)A=Math.ceil(B/Q.maxTextureSize),B=Q.maxTextureSize;let T=new Float32Array(B*A*4*E),O=new C7(T,B,A,E);O.type=N9,O.needsUpdate=!0;let L=_*4;for(let m=0;m<E;m++){let S=N[m],p=D[m],t=I[m],P=B*A*4*m;for(let c=0;c<S.count;c++){let o=c*L;if(q===!0)Z.fromBufferAttribute(S,c),T[P+o+0]=Z.x,T[P+o+1]=Z.y,T[P+o+2]=Z.z,T[P+o+3]=0;if(k===!0)Z.fromBufferAttribute(p,c),T[P+o+4]=Z.x,T[P+o+5]=Z.y,T[P+o+6]=Z.z,T[P+o+7]=0;if(z===!0)Z.fromBufferAttribute(t,c),T[P+o+8]=Z.x,T[P+o+9]=Z.y,T[P+o+10]=Z.z,T[P+o+11]=t.itemSize===4?Z.w:1}}G={count:E,texture:O,size:new a0(B,A)},W.set(Y,G),Y.addEventListener("dispose",y)}if(H.isInstancedMesh===!0&&H.morphTexture!==null)X.getUniforms().setValue(J,"morphTexture",H.morphTexture,$);else{let q=0;for(let z=0;z<U.length;z++)q+=U[z];let k=Y.morphTargetsRelative?1:1-q;X.getUniforms().setValue(J,"morphTargetBaseInfluence",k),X.getUniforms().setValue(J,"morphTargetInfluences",U)}X.getUniforms().setValue(J,"morphTargetsTexture",G.texture,$),X.getUniforms().setValue(J,"morphTargetsTextureSize",G.size)}return{update:K}}function _X(J,Q,$,W,Z){let K=new WeakMap;function H(U){let F=Z.render.frame,E=U.geometry,G=Q.get(U,E);if(K.get(G)!==F)Q.update(G),K.set(G,F);if(U.isInstancedMesh){if(U.hasEventListener("dispose",X)===!1)U.addEventListener("dispose",X);if(K.get(U)!==F){if($.update(U.instanceMatrix,J.ARRAY_BUFFER),U.instanceColor!==null)$.update(U.instanceColor,J.ARRAY_BUFFER);K.set(U,F)}}if(U.isSkinnedMesh){let q=U.skeleton;if(K.get(q)!==F)q.update(),K.set(q,F)}return G}function Y(){K=new WeakMap}function X(U){let F=U.target;if(F.removeEventListener("dispose",X),W.releaseStatesOfObject(F),$.remove(F.instanceMatrix),F.instanceColor!==null)$.remove(F.instanceColor)}return{update:H,dispose:Y}}var PX={[I6]:"LINEAR_TONE_MAPPING",[A6]:"REINHARD_TONE_MAPPING",[_6]:"CINEON_TONE_MAPPING",[P6]:"ACES_FILMIC_TONE_MAPPING",[w6]:"AGX_TONE_MAPPING",[T6]:"NEUTRAL_TONE_MAPPING",[C6]:"CUSTOM_TONE_MAPPING"};function CX(J,Q,$,W,Z,K){let H=new mJ(Q,$,{type:J,depthBuffer:Z,stencilBuffer:K,samples:W?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),Y=null,X=null,U=null,F=new bJ;F.setAttribute("position",new hJ([-1,3,0,-1,-1,0,3,-1,0],3)),F.setAttribute("uv",new hJ([0,2,0,0,2,0],2));let E=new TQ({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),G=new D9(F,E),q=new dQ(-1,1,1,-1,0,1),k=null,z=null,N=!1,D,I=null,_=[],B=!1;this.setSize=function(A,T){if(H.setSize(A,T),Y!==null)Y.setSize(A,T);if(X!==null)X.setSize(A,T);for(let O=0;O<_.length;O++){let L=_[O];if(L.setSize)L.setSize(A,T)}},this.setEffects=function(A){_=A,B=_.length>0&&_[0].isRenderPass===!0;let{width:T,height:O}=H;if(_.length>0&&Y===null)Y=new mJ(T,O,{type:J9,depthBuffer:!1,stencilBuffer:!1}),X=new mJ(T,O,{type:J9,depthBuffer:!1,stencilBuffer:!1});let L=Z===!0&&_.some((y)=>y.needsDepthTexture===!0);if(L!==(H.depthTexture!==null)){if(L===!0&&U===null){if(U=new w9(T,O),K===!0)U.format=P9,U.type=x9}H.dispose(),H.depthTexture=L?U:null,H.resolveDepthBuffer=L,H.storeMultisampledDepthBuffer=L}for(let y=0;y<_.length;y++){let m=_[y];if(m.setSize)m.setSize(T,O);if(L&&m.needsDepthTexture===!0&&m.setDepthTexture)m.setDepthTexture(U)}},this.begin=function(A,T){if(N)return!1;if(A.toneMapping===eJ&&_.length===0)return!1;if(I=T,T!==null){let{width:O,height:L}=T;if(H.width!==O||H.height!==L)this.setSize(O,L)}if(B===!1)A.setRenderTarget(H);return D=A.toneMapping,A.toneMapping=eJ,!0},this.hasRenderPass=function(){return B},this.end=function(A,T){A.toneMapping=D,N=!0;let O=H,L=Y;for(let y=0;y<_.length;y++){let m=_[y];if(m.enabled===!1)continue;if(m.render(A,L,O,T),m.needsSwap!==!1)O=L,L=L===Y?X:Y}if(k!==A.outputColorSpace||z!==A.toneMapping){if(k=A.outputColorSpace,z=A.toneMapping,E.defines={},u0.getTransfer(k)===QJ)E.defines.SRGB_TRANSFER="";let y=PX[z];if(y)E.defines[y]="";E.needsUpdate=!0}E.uniforms.tDiffuse.value=O.texture,A.setRenderTarget(I),A.render(G,q),I=null,N=!1},this.isCompositing=function(){return N},this.dispose=function(){if(H.dispose(),Y!==null)Y.dispose();if(X!==null)X.dispose();F.dispose(),E.dispose()}}var DZ=new _J,OZ=new w9(1,1),RZ=new h7(1),MZ=new C7,kZ=new AQ,LZ=new f7,iW=[],oW=[],aW=new Float32Array(16),rW=new Float32Array(9),tW=new Float32Array(4);function R8(J,Q,$){let W=J[0];if(W<=0||W>0)return J;let Z=Q*$,K=iW[Z];if(K===void 0)K=new Float32Array(Z),iW[Z]=K;if(Q!==0){W.toArray(K,0);for(let H=1,Y=0;H!==Q;++H)Y+=$,J[H].toArray(K,Y)}return K}function EJ(J,Q){if(J.length!==Q.length)return!1;for(let $=0,W=J.length;$<W;$++)if(J[$]!==Q[$])return!1;return!0}function qJ(J,Q){for(let $=0,W=Q.length;$<W;$++)J[$]=Q[$]}function c7(J,Q){let $=oW[Q];if($===void 0)$=new Int32Array(Q),oW[Q]=$;for(let W=0;W!==Q;++W)$[W]=J.allocateTextureUnit();return $}function wX(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1f(this.addr,Q),$[0]=Q}function TX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2f(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(EJ($,Q))return;J.uniform2fv(this.addr,Q),qJ($,Q)}}function SX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3f(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else if(Q.r!==void 0){if($[0]!==Q.r||$[1]!==Q.g||$[2]!==Q.b)J.uniform3f(this.addr,Q.r,Q.g,Q.b),$[0]=Q.r,$[1]=Q.g,$[2]=Q.b}else{if(EJ($,Q))return;J.uniform3fv(this.addr,Q),qJ($,Q)}}function jX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4f(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(EJ($,Q))return;J.uniform4fv(this.addr,Q),qJ($,Q)}}function yX(J,Q){let $=this.cache,W=Q.elements;if(W===void 0){if(EJ($,Q))return;J.uniformMatrix2fv(this.addr,!1,Q),qJ($,Q)}else{if(EJ($,W))return;tW.set(W),J.uniformMatrix2fv(this.addr,!1,tW),qJ($,W)}}function vX(J,Q){let $=this.cache,W=Q.elements;if(W===void 0){if(EJ($,Q))return;J.uniformMatrix3fv(this.addr,!1,Q),qJ($,Q)}else{if(EJ($,W))return;rW.set(W),J.uniformMatrix3fv(this.addr,!1,rW),qJ($,W)}}function fX(J,Q){let $=this.cache,W=Q.elements;if(W===void 0){if(EJ($,Q))return;J.uniformMatrix4fv(this.addr,!1,Q),qJ($,Q)}else{if(EJ($,W))return;aW.set(W),J.uniformMatrix4fv(this.addr,!1,aW),qJ($,W)}}function hX(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1i(this.addr,Q),$[0]=Q}function bX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2i(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(EJ($,Q))return;J.uniform2iv(this.addr,Q),qJ($,Q)}}function xX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3i(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else{if(EJ($,Q))return;J.uniform3iv(this.addr,Q),qJ($,Q)}}function gX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4i(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(EJ($,Q))return;J.uniform4iv(this.addr,Q),qJ($,Q)}}function pX(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1ui(this.addr,Q),$[0]=Q}function mX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2ui(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(EJ($,Q))return;J.uniform2uiv(this.addr,Q),qJ($,Q)}}function lX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3ui(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else{if(EJ($,Q))return;J.uniform3uiv(this.addr,Q),qJ($,Q)}}function dX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4ui(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(EJ($,Q))return;J.uniform4uiv(this.addr,Q),qJ($,Q)}}function n7(J){if(J.version===0)J.compareFunction=MQ,J.needsUpdate=!0;return J}function uX(J,Q,$){let W=this.cache,Z=$.allocateTextureUnit();if(W[0]!==Z)J.uniform1i(this.addr,Z),W[0]=Z;let K;if(this.type===J.SAMPLER_2D_SHADOW)K=n7(OZ);else K=DZ;$.setTexture2D(Q||K,Z)}function cX(J,Q,$){let W=this.cache,Z=$.allocateTextureUnit();if(W[0]!==Z)J.uniform1i(this.addr,Z),W[0]=Z;$.setTexture3D(Q||kZ,Z)}function nX(J,Q,$){let W=this.cache,Z=$.allocateTextureUnit();if(W[0]!==Z)J.uniform1i(this.addr,Z),W[0]=Z;let K;if(this.type===J.SAMPLER_CUBE_SHADOW)K=n7(RZ);else K=LZ;$.setTextureCube(Q||K,Z)}function sX(J,Q,$){let W=this.cache,Z=$.allocateTextureUnit();if(W[0]!==Z)J.uniform1i(this.addr,Z),W[0]=Z;$.setTexture2DArray(Q||MZ,Z)}function iX(J){switch(J){case 5126:return wX;case 35664:return TX;case 35665:return SX;case 35666:return jX;case 35674:return yX;case 35675:return vX;case 35676:return fX;case 5124:case 35670:return hX;case 35667:case 35671:return bX;case 35668:case 35672:return xX;case 35669:case 35673:return gX;case 5125:return pX;case 36294:return mX;case 36295:return lX;case 36296:return dX;case 35678:case 36198:case 36298:case 36306:case 35682:return uX;case 35679:case 36299:case 36307:return cX;case 35680:case 36300:case 36308:case 36293:return nX;case 36289:case 36303:case 36311:case 36292:return sX}}function oX(J,Q){J.uniform1fv(this.addr,Q)}function aX(J,Q){let $=R8(Q,this.size,2);J.uniform2fv(this.addr,$)}function rX(J,Q){let $=R8(Q,this.size,3);J.uniform3fv(this.addr,$)}function tX(J,Q){let $=R8(Q,this.size,4);J.uniform4fv(this.addr,$)}function eX(J,Q){let $=R8(Q,this.size,4);J.uniformMatrix2fv(this.addr,!1,$)}function JU(J,Q){let $=R8(Q,this.size,9);J.uniformMatrix3fv(this.addr,!1,$)}function QU(J,Q){let $=R8(Q,this.size,16);J.uniformMatrix4fv(this.addr,!1,$)}function $U(J,Q){J.uniform1iv(this.addr,Q)}function WU(J,Q){J.uniform2iv(this.addr,Q)}function ZU(J,Q){J.uniform3iv(this.addr,Q)}function KU(J,Q){J.uniform4iv(this.addr,Q)}function HU(J,Q){J.uniform1uiv(this.addr,Q)}function YU(J,Q){J.uniform2uiv(this.addr,Q)}function XU(J,Q){J.uniform3uiv(this.addr,Q)}function UU(J,Q){J.uniform4uiv(this.addr,Q)}function GU(J,Q,$){let W=this.cache,Z=Q.length,K=c7($,Z);if(!EJ(W,K))J.uniform1iv(this.addr,K),qJ(W,K);let H;if(this.type===J.SAMPLER_2D_SHADOW)H=n7(OZ);else H=DZ;for(let Y=0;Y!==Z;++Y)$.setTexture2D(Q[Y]||H,K[Y])}function NU(J,Q,$){let W=this.cache,Z=Q.length,K=c7($,Z);if(!EJ(W,K))J.uniform1iv(this.addr,K),qJ(W,K);for(let H=0;H!==Z;++H)$.setTexture3D(Q[H]||kZ,K[H])}function EU(J,Q,$){let W=this.cache,Z=Q.length,K=c7($,Z);if(!EJ(W,K))J.uniform1iv(this.addr,K),qJ(W,K);let H;if(this.type===J.SAMPLER_CUBE_SHADOW)H=n7(RZ);else H=LZ;for(let Y=0;Y!==Z;++Y)$.setTextureCube(Q[Y]||H,K[Y])}function qU(J,Q,$){let W=this.cache,Z=Q.length,K=c7($,Z);if(!EJ(W,K))J.uniform1iv(this.addr,K),qJ(W,K);for(let H=0;H!==Z;++H)$.setTexture2DArray(Q[H]||MZ,K[H])}function FU(J){switch(J){case 5126:return oX;case 35664:return aX;case 35665:return rX;case 35666:return tX;case 35674:return eX;case 35675:return JU;case 35676:return QU;case 5124:case 35670:return $U;case 35667:case 35671:return WU;case 35668:case 35672:return ZU;case 35669:case 35673:return KU;case 5125:return HU;case 36294:return YU;case 36295:return XU;case 36296:return UU;case 35678:case 36198:case 36298:case 36306:case 35682:return GU;case 35679:case 36299:case 36307:return NU;case 35680:case 36300:case 36308:case 36293:return EU;case 36289:case 36303:case 36311:case 36292:return qU}}class VZ{constructor(J,Q,$){this.id=J,this.addr=$,this.cache=[],this.type=Q.type,this.setValue=iX(Q.type)}}class BZ{constructor(J,Q,$){this.id=J,this.addr=$,this.cache=[],this.type=Q.type,this.size=Q.size,this.setValue=FU(Q.type)}}class zZ{constructor(J){this.id=J,this.seq=[],this.map={}}setValue(J,Q,$){let W=this.seq;for(let Z=0,K=W.length;Z!==K;++Z){let H=W[Z];H.setValue(J,Q[H.id],$)}}}var iQ=/(\w+)(\])?(\[|\.)?/g;function eW(J,Q){J.seq.push(Q),J.map[Q.id]=Q}function DU(J,Q,$){let W=J.name,Z=W.length;iQ.lastIndex=0;while(!0){let K=iQ.exec(W),H=iQ.lastIndex,Y=K[1],X=K[2]==="]",U=K[3];if(X)Y=Y|0;if(U===void 0||U==="["&&H+2===Z){eW($,U===void 0?new VZ(Y,J,Q):new BZ(Y,J,Q));break}else{let E=$.map[Y];if(E===void 0)E=new zZ(Y),eW($,E);$=E}}}class m8{constructor(J,Q){this.seq=[],this.map={};let $=J.getProgramParameter(Q,J.ACTIVE_UNIFORMS);for(let K=0;K<$;++K){let H=J.getActiveUniform(Q,K),Y=J.getUniformLocation(Q,H.name);DU(H,Y,this)}let W=[],Z=[];for(let K of this.seq)if(K.type===J.SAMPLER_2D_SHADOW||K.type===J.SAMPLER_CUBE_SHADOW||K.type===J.SAMPLER_2D_ARRAY_SHADOW)W.push(K);else Z.push(K);if(W.length>0)this.seq=W.concat(Z)}setValue(J,Q,$,W){let Z=this.map[Q];if(Z!==void 0)Z.setValue(J,$,W)}setOptional(J,Q,$){let W=Q[$];if(W!==void 0)this.setValue(J,$,W)}static upload(J,Q,$,W){for(let Z=0,K=Q.length;Z!==K;++Z){let H=Q[Z],Y=$[H.id];if(Y.needsUpdate!==!1)H.setValue(J,Y.value,W)}}static seqWithValue(J,Q){let $=[];for(let W=0,Z=J.length;W!==Z;++W){let K=J[W];if(K.id in Q)$.push(K)}return $}}function JZ(J,Q,$){let W=J.createShader(Q);return J.shaderSource(W,$),J.compileShader(W),W}var OU=37297,RU=0;function MU(J,Q){let $=J.split(`
`),W=[],Z=Math.max(Q-6,0),K=Math.min(Q+6,$.length);for(let H=Z;H<K;H++){let Y=H+1;W.push(`${Y===Q?">":" "} ${Y}: ${$[H]}`)}return W.join(`
`)}var QZ=new f0;function kU(J){u0._getMatrix(QZ,u0.workingColorSpace,J);let Q=`mat3( ${QZ.elements.map(($)=>$.toFixed(4))} )`;switch(u0.getTransfer(J)){case DQ:return[Q,"LinearTransferOETF"];case QJ:return[Q,"sRGBTransferOETF"];default:return S0("WebGLProgram: Unsupported color space: ",J),[Q,"LinearTransferOETF"]}}function $Z(J,Q,$){let W=J.getShaderParameter(Q,J.COMPILE_STATUS),K=(J.getShaderInfoLog(Q)||"").trim();if(W&&K==="")return"";let H=/ERROR: 0:(\d+)/.exec(K);if(H){let Y=parseInt(H[1]);return $.toUpperCase()+`

`+K+`

`+MU(J.getShaderSource(Q),Y)}else return K}function LU(J,Q){let $=kU(Q);return[`vec4 ${J}( vec4 value ) {`,`	return ${$[1]}( vec4( ${$[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var VU={[I6]:"Linear",[A6]:"Reinhard",[_6]:"Cineon",[P6]:"ACESFilmic",[w6]:"AgX",[T6]:"Neutral",[C6]:"Custom"};function BU(J,Q){let $=VU[Q];if($===void 0)return S0("WebGLProgram: Unsupported toneMapping:",Q),"vec3 "+J+"( vec3 color ) { return LinearToneMapping( color ); }";return"vec3 "+J+"( vec3 color ) { return "+$+"ToneMapping( color ); }"}var l7=new x;function zU(){u0.getLuminanceCoefficients(l7);let J=l7.x.toFixed(4),Q=l7.y.toFixed(4),$=l7.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${J}, ${Q}, ${$} );`,"\treturn dot( weights, rgb );","}"].join(`
`)}function IU(J){return[J.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",J.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(p8).join(`
`)}function AU(J){let Q=[];for(let $ in J){let W=J[$];if(W===!1)continue;Q.push("#define "+$+" "+W)}return Q.join(`
`)}function _U(J,Q){let $={},W=J.getProgramParameter(Q,J.ACTIVE_ATTRIBUTES);for(let Z=0;Z<W;Z++){let K=J.getActiveAttrib(Q,Z),H=K.name,Y=1;if(K.type===J.FLOAT_MAT2)Y=2;if(K.type===J.FLOAT_MAT3)Y=3;if(K.type===J.FLOAT_MAT4)Y=4;$[H]={type:K.type,location:J.getAttribLocation(Q,H),locationSize:Y}}return $}function p8(J){return J!==""}function WZ(J,Q){let $=Q.numSpotLightShadows+Q.numSpotLightMaps-Q.numSpotLightShadowsWithMaps;return J.replace(/NUM_SUN_LIGHTS/g,Q.numSunLights).replace(/NUM_DIR_LIGHTS/g,Q.numDirLights).replace(/NUM_SPOT_LIGHTS/g,Q.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,Q.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,$).replace(/NUM_RECT_AREA_LIGHTS/g,Q.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,Q.numPointLights).replace(/NUM_HEMI_LIGHTS/g,Q.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,Q.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,Q.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,Q.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,Q.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,Q.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,Q.numLightProbeGrids)}function ZZ(J,Q){return J.replace(/NUM_CLIPPING_PLANES/g,Q.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,Q.numClippingPlanes-Q.numClipIntersection)}var PU=/^[ \t]*#include +<([\w\d./]+)>/gm;function aQ(J){return J.replace(PU,CU)}function CU(J,Q){let $=p0[Q];if($===void 0)throw Error("THREE.WebGLProgram: Can not resolve #include <"+Q+">");return aQ($)}var wU=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function KZ(J){return J.replace(wU,TU)}function TU(J,Q,$,W){let Z="";for(let K=parseInt(Q);K<parseInt($);K++)Z+=W.replace(/\[\s*i\s*\]/g,"[ "+K+" ]").replace(/UNROLLED_LOOP_INDEX/g,K);return Z}function HZ(J){let Q=`precision ${J.precision} float;
	precision ${J.precision} int;
	precision ${J.precision} sampler2D;
	precision ${J.precision} samplerCube;
	precision ${J.precision} sampler3D;
	precision ${J.precision} sampler2DArray;
	precision ${J.precision} sampler2DShadow;
	precision ${J.precision} samplerCubeShadow;
	precision ${J.precision} sampler2DArrayShadow;
	precision ${J.precision} isampler2D;
	precision ${J.precision} isampler3D;
	precision ${J.precision} isamplerCube;
	precision ${J.precision} isampler2DArray;
	precision ${J.precision} usampler2D;
	precision ${J.precision} usampler3D;
	precision ${J.precision} usamplerCube;
	precision ${J.precision} usampler2DArray;
	`;if(J.precision==="highp")Q+=`
#define HIGH_PRECISION`;else if(J.precision==="mediump")Q+=`
#define MEDIUM_PRECISION`;else if(J.precision==="lowp")Q+=`
#define LOW_PRECISION`;return Q}var SU={[_8]:"SHADOWMAP_TYPE_PCF",[G8]:"SHADOWMAP_TYPE_VSM"};function jU(J){return SU[J.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var yU={[q8]:"ENVMAP_MODE_REFRACTION"};function vU(J){if(J.envMap===!1)return"ENVMAP_MODE_REFLECTION";return yU[J.envMapMode]||"ENVMAP_MODE_REFLECTION"}var fU={[qW]:"ENVMAP_BLENDING_MULTIPLY",[FW]:"ENVMAP_BLENDING_MIX",[DW]:"ENVMAP_BLENDING_ADD"};function hU(J){if(J.envMap===!1)return"ENVMAP_BLENDING_NONE";return fU[J.combine]||"ENVMAP_BLENDING_NONE"}function bU(J,Q,$,W){let Z=J.getContext(),K=$.defines,H=$.vertexShader,Y=$.fragmentShader,X=jU($),U=$.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",F=vU($),E=hU($),G=IU($),q=AU(K),k=Z.createProgram(),z,N,D=$.glslVersion?"#version "+$.glslVersion+`
`:"";if($.isRawShaderMaterial){if(z=["#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,q].filter(p8).join(`
`),z.length>0)z+=`
`;if(N=["#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,q].filter(p8).join(`
`),N.length>0)N+=`
`}else z=[HZ($),"#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,q,$.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",$.batching?"#define USE_BATCHING":"",$.batchingColor?"#define USE_BATCHING_COLOR":"",$.instancing?"#define USE_INSTANCING":"",$.instancingColor?"#define USE_INSTANCING_COLOR":"",$.instancingMorph?"#define USE_INSTANCING_MORPH":"",$.useFog&&$.fog?"#define USE_FOG":"",$.useFog&&$.fogExp2?"#define FOG_EXP2":"",$.map?"#define USE_MAP":"",$.envMap?"#define USE_ENVMAP":"",$.envMap?"#define "+F:"",$.lightMap?"#define USE_LIGHTMAP":"",$.aoMap?"#define USE_AOMAP":"",$.bumpMap?"#define USE_BUMPMAP":"",$.normalMap?"#define USE_NORMALMAP":"",$.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",$.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",$.displacementMap?"#define USE_DISPLACEMENTMAP":"",$.emissiveMap?"#define USE_EMISSIVEMAP":"",$.anisotropy?"#define USE_ANISOTROPY":"",$.anisotropyMap?"#define USE_ANISOTROPYMAP":"",$.clearcoatMap?"#define USE_CLEARCOATMAP":"",$.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",$.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",$.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",$.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",$.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",$.specularMap?"#define USE_SPECULARMAP":"",$.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",$.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",$.roughnessMap?"#define USE_ROUGHNESSMAP":"",$.metalnessMap?"#define USE_METALNESSMAP":"",$.alphaMap?"#define USE_ALPHAMAP":"",$.alphaHash?"#define USE_ALPHAHASH":"",$.transmission?"#define USE_TRANSMISSION":"",$.transmissionMap?"#define USE_TRANSMISSIONMAP":"",$.thicknessMap?"#define USE_THICKNESSMAP":"",$.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",$.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",$.mapUv?"#define MAP_UV "+$.mapUv:"",$.alphaMapUv?"#define ALPHAMAP_UV "+$.alphaMapUv:"",$.lightMapUv?"#define LIGHTMAP_UV "+$.lightMapUv:"",$.aoMapUv?"#define AOMAP_UV "+$.aoMapUv:"",$.emissiveMapUv?"#define EMISSIVEMAP_UV "+$.emissiveMapUv:"",$.bumpMapUv?"#define BUMPMAP_UV "+$.bumpMapUv:"",$.normalMapUv?"#define NORMALMAP_UV "+$.normalMapUv:"",$.displacementMapUv?"#define DISPLACEMENTMAP_UV "+$.displacementMapUv:"",$.metalnessMapUv?"#define METALNESSMAP_UV "+$.metalnessMapUv:"",$.roughnessMapUv?"#define ROUGHNESSMAP_UV "+$.roughnessMapUv:"",$.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+$.anisotropyMapUv:"",$.clearcoatMapUv?"#define CLEARCOATMAP_UV "+$.clearcoatMapUv:"",$.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+$.clearcoatNormalMapUv:"",$.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+$.clearcoatRoughnessMapUv:"",$.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+$.diffuseRoughnessMapUv:"",$.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+$.iridescenceMapUv:"",$.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+$.iridescenceThicknessMapUv:"",$.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+$.sheenColorMapUv:"",$.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+$.sheenRoughnessMapUv:"",$.specularMapUv?"#define SPECULARMAP_UV "+$.specularMapUv:"",$.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+$.specularColorMapUv:"",$.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+$.specularIntensityMapUv:"",$.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+$.transmissionMapUv:"",$.thicknessMapUv?"#define THICKNESSMAP_UV "+$.thicknessMapUv:"",$.vertexTangents&&$.flatShading===!1?"#define USE_TANGENT":"",$.vertexNormals?"#define HAS_NORMAL":"",$.vertexColors?"#define USE_COLOR":"",$.vertexAlphas?"#define USE_COLOR_ALPHA":"",$.vertexUv1s?"#define USE_UV1":"",$.vertexUv2s?"#define USE_UV2":"",$.vertexUv3s?"#define USE_UV3":"",$.pointsUvs?"#define USE_POINTS_UV":"",$.flatShading?"#define FLAT_SHADED":"",$.skinning?"#define USE_SKINNING":"",$.morphTargets?"#define USE_MORPHTARGETS":"",$.morphNormals&&$.flatShading===!1?"#define USE_MORPHNORMALS":"",$.morphColors?"#define USE_MORPHCOLORS":"",$.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+$.morphTextureStride:"",$.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+$.morphTargetsCount:"",$.doubleSided?"#define DOUBLE_SIDED":"",$.flipSided?"#define FLIP_SIDED":"",$.shadowMapEnabled?"#define USE_SHADOWMAP":"",$.shadowMapEnabled?"#define "+X:"",$.sizeAttenuation?"#define USE_SIZEATTENUATION":"",$.numLightProbes>0?"#define USE_LIGHT_PROBES":"",$.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",$.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","\tattribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","\tattribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","\tuniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","\tattribute vec2 uv1;","#endif","#ifdef USE_UV2","\tattribute vec2 uv2;","#endif","#ifdef USE_UV3","\tattribute vec2 uv3;","#endif","#ifdef USE_TANGENT","\tattribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","\tattribute vec4 color;","#elif defined( USE_COLOR )","\tattribute vec3 color;","#endif","#ifdef USE_SKINNING","\tattribute vec4 skinIndex;","\tattribute vec4 skinWeight;","#endif",`
`].filter(p8).join(`
`),N=[HZ($),"#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,q,$.useFog&&$.fog?"#define USE_FOG":"",$.useFog&&$.fogExp2?"#define FOG_EXP2":"",$.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",$.map?"#define USE_MAP":"",$.matcap?"#define USE_MATCAP":"",$.envMap?"#define USE_ENVMAP":"",$.envMap?"#define "+U:"",$.envMap?"#define "+F:"",$.envMap?"#define "+E:"",$.envMapPMREM?"#define ENVMAP_MAX_LOD "+$.envMapMaxLod+".0":"",$.envMapPMREM?"#define ENVMAP_SIZE "+$.envMapSize+".0":"",$.lightMap?"#define USE_LIGHTMAP":"",$.aoMap?"#define USE_AOMAP":"",$.bumpMap?"#define USE_BUMPMAP":"",$.normalMap?"#define USE_NORMALMAP":"",$.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",$.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",$.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",$.emissiveMap?"#define USE_EMISSIVEMAP":"",$.anisotropy?"#define USE_ANISOTROPY":"",$.anisotropyMap?"#define USE_ANISOTROPYMAP":"",$.clearcoat?"#define USE_CLEARCOAT":"",$.clearcoatMap?"#define USE_CLEARCOATMAP":"",$.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",$.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",$.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",$.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",$.dispersion?"#define USE_DISPERSION":"",$.retroreflection?"#define USE_RETROREFLECTION":"",$.iridescence?"#define USE_IRIDESCENCE":"",$.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",$.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",$.specularMap?"#define USE_SPECULARMAP":"",$.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",$.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",$.roughnessMap?"#define USE_ROUGHNESSMAP":"",$.metalnessMap?"#define USE_METALNESSMAP":"",$.alphaMap?"#define USE_ALPHAMAP":"",$.alphaTest?"#define USE_ALPHATEST":"",$.alphaHash?"#define USE_ALPHAHASH":"",$.sheen?"#define USE_SHEEN":"",$.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",$.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",$.transmission?"#define USE_TRANSMISSION":"",$.transmissionMap?"#define USE_TRANSMISSIONMAP":"",$.thicknessMap?"#define USE_THICKNESSMAP":"",$.vertexTangents&&$.flatShading===!1?"#define USE_TANGENT":"",$.vertexColors||$.instancingColor?"#define USE_COLOR":"",$.vertexAlphas||$.batchingColor?"#define USE_COLOR_ALPHA":"",$.vertexUv1s?"#define USE_UV1":"",$.vertexUv2s?"#define USE_UV2":"",$.vertexUv3s?"#define USE_UV3":"",$.pointsUvs?"#define USE_POINTS_UV":"",$.gradientMap?"#define USE_GRADIENTMAP":"",$.flatShading?"#define FLAT_SHADED":"",$.doubleSided?"#define DOUBLE_SIDED":"",$.flipSided?"#define FLIP_SIDED":"",$.shadowMapEnabled?"#define USE_SHADOWMAP":"",$.shadowMapEnabled?"#define "+X:"",$.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",$.numLightProbes>0?"#define USE_LIGHT_PROBES":"",$.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",$.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",$.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",$.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",$.toneMapping!==eJ?"#define TONE_MAPPING":"",$.toneMapping!==eJ?p0.tonemapping_pars_fragment:"",$.toneMapping!==eJ?BU("toneMapping",$.toneMapping):"",$.dithering?"#define DITHERING":"",$.opaque?"#define OPAQUE":"",p0.colorspace_pars_fragment,LU("linearToOutputTexel",$.outputColorSpace),zU(),$.useDepthPacking?"#define DEPTH_PACKING "+$.depthPacking:"",`
`].filter(p8).join(`
`);if(H=aQ(H),H=WZ(H,$),H=ZZ(H,$),Y=aQ(Y),Y=WZ(Y,$),Y=ZZ(Y,$),H=KZ(H),Y=KZ(Y),$.isRawShaderMaterial!==!0)D=`#version 300 es
`,z=[G,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+z,N=["#define varying in",$.glslVersion===kQ?"":"layout(location = 0) out highp vec4 pc_fragColor;",$.glslVersion===kQ?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+N;let I=D+z+H,_=D+N+Y,B=JZ(Z,Z.VERTEX_SHADER,I),A=JZ(Z,Z.FRAGMENT_SHADER,_);if(Z.attachShader(k,B),Z.attachShader(k,A),$.index0AttributeName!==void 0)Z.bindAttribLocation(k,0,$.index0AttributeName);else if($.hasPositionAttribute===!0)Z.bindAttribLocation(k,0,"position");Z.linkProgram(k);function T(m){if(J.debug.checkShaderErrors){let S=Z.getProgramInfoLog(k)||"",p=Z.getShaderInfoLog(B)||"",t=Z.getShaderInfoLog(A)||"",P=S.trim(),c=p.trim(),o=t.trim(),v=!0,Z0=!0;if(Z.getProgramParameter(k,Z.LINK_STATUS)===!1)if(v=!1,typeof J.debug.onShaderError==="function")J.debug.onShaderError(Z,k,B,A);else{let u=$Z(Z,B,"vertex"),a=$Z(Z,A,"fragment");v0("WebGLProgram: Shader Error "+Z.getError()+" - VALIDATE_STATUS "+Z.getProgramParameter(k,Z.VALIDATE_STATUS)+`

Material Name: `+m.name+`
Material Type: `+m.type+`

Program Info Log: `+P+`
`+u+`
`+a)}else if(P!=="")S0("WebGLProgram: Program Info Log:",P);else if(c===""||o==="")Z0=!1;if(Z0)m.diagnostics={runnable:v,programLog:P,vertexShader:{log:c,prefix:z},fragmentShader:{log:o,prefix:N}}}Z.deleteShader(B),Z.deleteShader(A),O=new m8(Z,k),L=_U(Z,k)}let O;this.getUniforms=function(){if(O===void 0)T(this);return O};let L;this.getAttributes=function(){if(L===void 0)T(this);return L};let y=$.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){if(y===!1)y=Z.getProgramParameter(k,OU);return y},this.destroy=function(){W.releaseStatesOfProgram(this),Z.deleteProgram(k),this.program=void 0},this.type=$.shaderType,this.name=$.shaderName,this.id=RU++,this.cacheKey=Q,this.usedTimes=1,this.program=k,this.vertexShader=B,this.fragmentShader=A,this}var xU=0;class IZ{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(J,Q,$){let W=this._getShaderCacheForMaterial(J);if(W.has(Q)===!1)W.add(Q),Q.usedTimes++;if(W.has($)===!1)W.add($),$.usedTimes++;return this}remove(J){let Q=this.materialCache.get(J);for(let $ of Q)if($.usedTimes--,$.usedTimes===0)this.shaderCache.delete($.code);return this.materialCache.delete(J),this}getVertexShaderStage(J){return this._getShaderStage(J.vertexShader)}getFragmentShaderStage(J){return this._getShaderStage(J.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(J){let Q=this.materialCache,$=Q.get(J);if($===void 0)$=new Set,Q.set(J,$);return $}_getShaderStage(J){let Q=this.shaderCache,$=Q.get(J);if($===void 0)$=new AZ(J),Q.set(J,$);return $}}class AZ{constructor(J){this.id=xU++,this.code=J,this.usedTimes=0}}function gU(J){return J===g9||J===_7||J===P7}function pU(J,Q,$,W,Z,K){let H=new w7,Y=new IZ,X=new Set,U=[],F=new Map,E=W.logarithmicDepthBuffer,G={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function q(O){if(X.add(O),O===0)return"uv";return`uv${O}`}function k(O,L,y,m,S,p){let t=m.fog,P=S.geometry,c=O.isMeshStandardMaterial||O.isMeshLambertMaterial||O.isMeshPhongMaterial?m.environment:null,o=O.isMeshStandardMaterial||O.isMeshLambertMaterial&&!O.envMap||O.isMeshPhongMaterial&&!O.envMap,v=Q.get(O.envMap||c,o),Z0=G[O.type],u=W.precision;if(O.precision!==null){if(u=W.getMaxPrecision(O.precision),u!==O.precision)S0("WebGLProgram.getParameters:",O.precision,"not supported, using",u,"instead.")}let a=P.morphAttributes.position||P.morphAttributes.normal||P.morphAttributes.color,Q0=a!==void 0?a.length:0,L0=0;if(P.morphAttributes.position!==void 0)L0=1;if(P.morphAttributes.normal!==void 0)L0=2;if(P.morphAttributes.color!==void 0)L0=3;let i,J0,R0,P0;if(Z0){let D0=$9[Z0];i=D0.vertexShader,J0=D0.fragmentShader}else{i=O.vertexShader,J0=O.fragmentShader;let D0=Y.getVertexShaderStage(O),e0=Y.getFragmentShaderStage(O);Y.update(O,D0,e0),R0=D0.id,P0=e0.id}let w0=J.getRenderTarget(),k0=J.state.buffers.depth.getReversed(),N0=S.isInstancedMesh===!0,M0=S.isBatchedMesh===!0,B0=!!O.map,h0=!!O.matcap,y0=!!v,s0=y0&&v.isPMREMTexture===!0,n0=!!O.aoMap,UJ=!!O.lightMap,kJ=!!O.bumpMap&&O.wireframe===!1,ZJ=!!O.normalMap,YJ=!!O.displacementMap,FJ=!!O.emissiveMap,TJ=!!O.metalnessMap,dJ=!!O.roughnessMap,j=O.anisotropy>0,uJ=O.clearcoat>0,t0=O.diffuseRoughness>0,DJ=O.dispersion>0,E0=O.retroreflectivity>0,$J=O.iridescence>0,j0=O.sheen>0,b0=O.transmission>0,VJ=j&&!!O.anisotropyMap,V=uJ&&!!O.clearcoatMap,R=uJ&&!!O.clearcoatNormalMap,f=uJ&&!!O.clearcoatRoughnessMap,e=t0&&!!O.diffuseRoughnessMap,r=$J&&!!O.iridescenceMap,K0=$J&&!!O.iridescenceThicknessMap,X0=j0&&!!O.sheenColorMap,l=j0&&!!O.sheenRoughnessMap,s=!!O.specularMap,H0=!!O.specularColorMap,C=!!O.specularIntensityMap,n=b0&&!!O.transmissionMap,d=b0&&!!O.thicknessMap,$0=!!O.gradientMap,W0=!!O.alphaMap,G0=O.alphaTest>0,C0=!!O.alphaHash,_0=!!O.extensions,F0=eJ;if(O.toneMapped){if(w0===null||w0.isXRRenderTarget===!0)F0=J.toneMapping}let T0=s0?v.isCompressedCubeTexture?v.image[0].mipmaps:v.mipmaps:null,g0={shaderID:Z0,shaderType:O.type,shaderName:O.name,vertexShader:i,fragmentShader:J0,defines:O.defines,customVertexShaderID:R0,customFragmentShaderID:P0,isRawShaderMaterial:O.isRawShaderMaterial===!0,glslVersion:O.glslVersion,precision:u,batching:M0,batchingColor:M0&&S._colorsTexture!==null,instancing:N0,instancingColor:N0&&S.instanceColor!==null,instancingMorph:N0&&S.morphTexture!==null,outputColorSpace:w0===null?J.outputColorSpace:w0.isXRRenderTarget===!0?w0.texture.colorSpace:u0.workingColorSpace,alphaToCoverage:!!O.alphaToCoverage,map:B0,matcap:h0,envMap:y0,envMapMode:y0&&v.mapping,envMapPMREM:s0,envMapMaxLod:s0?T0.length-1:null,envMapSize:s0?T0[0].width:null,aoMap:n0,lightMap:UJ,bumpMap:kJ,normalMap:ZJ,displacementMap:YJ,emissiveMap:FJ,normalMapObjectSpace:ZJ&&O.normalMapType===_W,normalMapTangentSpace:ZJ&&O.normalMapType===qQ,packedNormalMap:ZJ&&O.normalMapType===qQ&&gU(O.normalMap.format),metalnessMap:TJ,roughnessMap:dJ,anisotropy:j,anisotropyMap:VJ,clearcoat:uJ,clearcoatMap:V,clearcoatNormalMap:R,clearcoatRoughnessMap:f,diffuseRoughness:t0,diffuseRoughnessMap:e,dispersion:DJ,retroreflection:E0,iridescence:$J,iridescenceMap:r,iridescenceThicknessMap:K0,sheen:j0,sheenColorMap:X0,sheenRoughnessMap:l,specularMap:s,specularColorMap:H0,specularIntensityMap:C,transmission:b0,transmissionMap:n,thicknessMap:d,gradientMap:$0,opaque:O.transparent===!1&&O.blending===P8&&O.alphaToCoverage===!1,alphaMap:W0,alphaTest:G0,alphaHash:C0,combine:O.combine,mapUv:B0&&q(O.map.channel),aoMapUv:n0&&q(O.aoMap.channel),lightMapUv:UJ&&q(O.lightMap.channel),bumpMapUv:kJ&&q(O.bumpMap.channel),normalMapUv:ZJ&&q(O.normalMap.channel),displacementMapUv:YJ&&q(O.displacementMap.channel),emissiveMapUv:FJ&&q(O.emissiveMap.channel),metalnessMapUv:TJ&&q(O.metalnessMap.channel),roughnessMapUv:dJ&&q(O.roughnessMap.channel),anisotropyMapUv:VJ&&q(O.anisotropyMap.channel),clearcoatMapUv:V&&q(O.clearcoatMap.channel),clearcoatNormalMapUv:R&&q(O.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:f&&q(O.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:e&&q(O.diffuseRoughnessMap.channel),iridescenceMapUv:r&&q(O.iridescenceMap.channel),iridescenceThicknessMapUv:K0&&q(O.iridescenceThicknessMap.channel),sheenColorMapUv:X0&&q(O.sheenColorMap.channel),sheenRoughnessMapUv:l&&q(O.sheenRoughnessMap.channel),specularMapUv:s&&q(O.specularMap.channel),specularColorMapUv:H0&&q(O.specularColorMap.channel),specularIntensityMapUv:C&&q(O.specularIntensityMap.channel),transmissionMapUv:n&&q(O.transmissionMap.channel),thicknessMapUv:d&&q(O.thicknessMap.channel),alphaMapUv:W0&&q(O.alphaMap.channel),vertexTangents:!!P.attributes.tangent&&(ZJ||j),vertexNormals:!!P.attributes.normal,vertexColors:O.vertexColors,vertexAlphas:O.vertexColors===!0&&!!P.attributes.color&&P.attributes.color.itemSize===4,pointsUvs:S.isPoints===!0&&!!P.attributes.uv&&(B0||W0),fog:!!t,useFog:O.fog===!0,fogExp2:!!t&&t.isFogExp2,flatShading:O.wireframe===!1&&(O.flatShading===!0||P.attributes.normal===void 0&&ZJ===!1&&(O.isMeshLambertMaterial||O.isMeshPhongMaterial||O.isMeshStandardMaterial||O.isMeshPhysicalMaterial)),sizeAttenuation:O.sizeAttenuation===!0,logarithmicDepthBuffer:E,reversedDepthBuffer:k0,skinning:S.isSkinnedMesh===!0,hasPositionAttribute:P.attributes.position!==void 0,morphTargets:P.morphAttributes.position!==void 0,morphNormals:P.morphAttributes.normal!==void 0,morphColors:P.morphAttributes.color!==void 0,morphTargetsCount:Q0,morphTextureStride:L0,numSunLights:L.sun.length,numDirLights:L.directional.length,numPointLights:L.point.length,numSpotLights:L.spot.length,numSpotLightMaps:L.spotLightMap.length,numRectAreaLights:L.rectArea.length,numHemiLights:L.hemi.length,numSunLightShadows:L.sunShadowMap.length,numDirLightShadows:L.directionalShadowMap.length,numPointLightShadows:L.pointShadowMap.length,numSpotLightShadows:L.spotShadowMap.length,numSpotLightShadowsWithMaps:L.numSpotLightShadowsWithMaps,numLightProbes:L.numLightProbes,numLightProbeGrids:p.filter((D0)=>D0.texture!==null).length,numClippingPlanes:K.numPlanes,numClipIntersection:K.numIntersection,dithering:O.dithering,shadowMapEnabled:J.shadowMap.enabled&&y.length>0,shadowMapType:J.shadowMap.type,toneMapping:F0,decodeVideoTexture:B0&&O.map.isVideoTexture===!0&&u0.getTransfer(O.map.colorSpace)===QJ,decodeVideoTextureEmissive:FJ&&O.emissiveMap.isVideoTexture===!0&&u0.getTransfer(O.emissiveMap.colorSpace)===QJ,premultipliedAlpha:O.premultipliedAlpha,doubleSided:O.side===tJ,flipSided:O.side===jJ,useDepthPacking:O.depthPacking>=0,depthPacking:O.depthPacking||0,index0AttributeName:O.index0AttributeName,extensionClipCullDistance:_0&&O.extensions.clipCullDistance===!0&&$.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(_0&&O.extensions.multiDraw===!0||M0)&&$.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:$.has("KHR_parallel_shader_compile"),customProgramCacheKey:O.customProgramCacheKey()};return g0.vertexUv1s=X.has(1),g0.vertexUv2s=X.has(2),g0.vertexUv3s=X.has(3),X.clear(),g0}function z(O){let L=[];if(O.shaderID)L.push(O.shaderID);else L.push(O.customVertexShaderID),L.push(O.customFragmentShaderID);if(O.defines!==void 0)for(let y in O.defines)L.push(y),L.push(O.defines[y]);if(O.isRawShaderMaterial===!1)N(L,O),D(L,O),L.push(J.outputColorSpace);return L.push(O.customProgramCacheKey),L.join()}function N(O,L){O.push(L.precision),O.push(L.outputColorSpace),O.push(L.envMapMode),O.push(L.envMapPMREM),O.push(L.envMapMaxLod),O.push(L.envMapSize),O.push(L.mapUv),O.push(L.alphaMapUv),O.push(L.lightMapUv),O.push(L.aoMapUv),O.push(L.bumpMapUv),O.push(L.normalMapUv),O.push(L.displacementMapUv),O.push(L.emissiveMapUv),O.push(L.metalnessMapUv),O.push(L.roughnessMapUv),O.push(L.anisotropyMapUv),O.push(L.clearcoatMapUv),O.push(L.clearcoatNormalMapUv),O.push(L.clearcoatRoughnessMapUv),O.push(L.diffuseRoughnessMapUv),O.push(L.iridescenceMapUv),O.push(L.iridescenceThicknessMapUv),O.push(L.sheenColorMapUv),O.push(L.sheenRoughnessMapUv),O.push(L.specularMapUv),O.push(L.specularColorMapUv),O.push(L.specularIntensityMapUv),O.push(L.transmissionMapUv),O.push(L.thicknessMapUv),O.push(L.combine),O.push(L.fogExp2),O.push(L.sizeAttenuation),O.push(L.morphTargetsCount),O.push(L.numSunLights),O.push(L.numDirLights),O.push(L.numPointLights),O.push(L.numSpotLights),O.push(L.numSpotLightMaps),O.push(L.numHemiLights),O.push(L.numRectAreaLights),O.push(L.numSunLightShadows),O.push(L.numDirLightShadows),O.push(L.numPointLightShadows),O.push(L.numSpotLightShadows),O.push(L.numSpotLightShadowsWithMaps),O.push(L.numLightProbes),O.push(L.numLightProbeGrids),O.push(L.shadowMapType),O.push(L.toneMapping),O.push(L.numClippingPlanes),O.push(L.numClipIntersection),O.push(L.depthPacking)}function D(O,L){if(H.disableAll(),L.instancing)H.enable(0);if(L.instancingColor)H.enable(1);if(L.instancingMorph)H.enable(2);if(L.matcap)H.enable(3);if(L.envMap)H.enable(4);if(L.normalMapObjectSpace)H.enable(5);if(L.normalMapTangentSpace)H.enable(6);if(L.clearcoat)H.enable(7);if(L.iridescence)H.enable(8);if(L.alphaTest)H.enable(9);if(L.vertexColors)H.enable(10);if(L.vertexAlphas)H.enable(11);if(L.vertexUv1s)H.enable(12);if(L.vertexUv2s)H.enable(13);if(L.vertexUv3s)H.enable(14);if(L.vertexTangents)H.enable(15);if(L.anisotropy)H.enable(16);if(L.alphaHash)H.enable(17);if(L.batching)H.enable(18);if(L.dispersion)H.enable(19);if(L.retroreflection)H.enable(24);if(L.diffuseRoughness)H.enable(25);if(L.batchingColor)H.enable(20);if(L.gradientMap)H.enable(21);if(L.packedNormalMap)H.enable(22);if(L.vertexNormals)H.enable(23);if(O.push(H.mask),H.disableAll(),L.fog)H.enable(0);if(L.useFog)H.enable(1);if(L.flatShading)H.enable(2);if(L.logarithmicDepthBuffer)H.enable(3);if(L.reversedDepthBuffer)H.enable(4);if(L.skinning)H.enable(5);if(L.morphTargets)H.enable(6);if(L.morphNormals)H.enable(7);if(L.morphColors)H.enable(8);if(L.premultipliedAlpha)H.enable(9);if(L.shadowMapEnabled)H.enable(10);if(L.doubleSided)H.enable(11);if(L.flipSided)H.enable(12);if(L.useDepthPacking)H.enable(13);if(L.dithering)H.enable(14);if(L.transmission)H.enable(15);if(L.sheen)H.enable(16);if(L.opaque)H.enable(17);if(L.pointsUvs)H.enable(18);if(L.decodeVideoTexture)H.enable(19);if(L.decodeVideoTextureEmissive)H.enable(20);if(L.alphaToCoverage)H.enable(21);if(L.numLightProbeGrids>0)H.enable(22);if(L.hasPositionAttribute)H.enable(23);O.push(H.mask)}function I(O){let L=G[O.type],y;if(L){let m=$9[L];y=gW.clone(m.uniforms)}else y=O.uniforms;return y}function _(O,L){let y=F.get(L);if(y!==void 0)++y.usedTimes;else y=new bU(J,L,O,Z),U.push(y),F.set(L,y);return y}function B(O){if(--O.usedTimes===0){let L=U.indexOf(O);U[L]=U[U.length-1],U.pop(),F.delete(O.cacheKey),O.destroy()}}function A(O){Y.remove(O)}function T(){Y.dispose()}return{getParameters:k,getProgramCacheKey:z,getUniforms:I,acquireProgram:_,releaseProgram:B,releaseShaderCache:A,programs:U,dispose:T}}function mU(){let J=new WeakMap;function Q(H){return J.has(H)}function $(H){let Y=J.get(H);if(Y===void 0)Y={},J.set(H,Y);return Y}function W(H){J.delete(H)}function Z(H,Y,X){J.get(H)[Y]=X}function K(){J=new WeakMap}return{has:Q,get:$,remove:W,update:Z,dispose:K}}function lU(J,Q){if(J.groupOrder!==Q.groupOrder)return J.groupOrder-Q.groupOrder;else if(J.renderOrder!==Q.renderOrder)return J.renderOrder-Q.renderOrder;else if(J.material.id!==Q.material.id)return J.material.id-Q.material.id;else if(J.materialVariant!==Q.materialVariant)return J.materialVariant-Q.materialVariant;else if(J.z!==Q.z)return J.z-Q.z;else return J.id-Q.id}function YZ(J,Q){if(J.groupOrder!==Q.groupOrder)return J.groupOrder-Q.groupOrder;else if(J.renderOrder!==Q.renderOrder)return J.renderOrder-Q.renderOrder;else if(J.z!==Q.z)return Q.z-J.z;else return J.id-Q.id}function XZ(){let J=[],Q=0,$=[],W=[],Z=[];function K(){Q=0,$.length=0,W.length=0,Z.length=0}function H(G){let q=0;if(G.isInstancedMesh)q+=2;if(G.isSkinnedMesh)q+=1;return q}function Y(G,q,k,z,N,D){let I=J[Q];if(I===void 0)I={id:G.id,object:G,geometry:q,material:k,materialVariant:H(G),groupOrder:z,renderOrder:G.renderOrder,z:N,group:D},J[Q]=I;else I.id=G.id,I.object=G,I.geometry=q,I.material=k,I.materialVariant=H(G),I.groupOrder=z,I.renderOrder=G.renderOrder,I.z=N,I.group=D;return Q++,I}function X(G,q,k,z,N,D,I){if(I.reversedDepth===!0)N=-N;let _=Y(G,q,k,z,N,D);if(k.transmission>0)W.push(_);else if(k.transparent===!0)Z.push(_);else $.push(_)}function U(G,q,k,z,N,D){let I=Y(G,q,k,z,N,D);if(k.transmission>0)W.unshift(I);else if(k.transparent===!0)Z.unshift(I);else $.unshift(I)}function F(G,q){if($.length>1)$.sort(G||lU);if(W.length>1)W.sort(q||YZ);if(Z.length>1)Z.sort(q||YZ)}function E(){for(let G=Q,q=J.length;G<q;G++){let k=J[G];if(k.id===null)break;k.id=null,k.object=null,k.geometry=null,k.material=null,k.group=null}}return{opaque:$,transmissive:W,transparent:Z,init:K,push:X,unshift:U,finish:E,sort:F}}function dU(){let J=new WeakMap;function Q(W,Z){let K=J.get(W),H;if(K===void 0)H=new XZ,J.set(W,[H]);else if(Z>=K.length)H=new XZ,K.push(H);else H=K[Z];return H}function $(){J=new WeakMap}return{get:Q,dispose:$}}function uU(){let J={};return{get:function(Q){if(J[Q.id]!==void 0)return J[Q.id];let $;switch(Q.type){case"SunLight":case"DirectionalLight":$={direction:new x,color:new m0};break;case"SpotLight":$={position:new x,direction:new x,color:new m0,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":$={position:new x,color:new m0,distance:0,decay:0};break;case"HemisphereLight":$={direction:new x,skyColor:new m0,groundColor:new m0};break;case"RectAreaLight":$={color:new m0,position:new x,halfWidth:new x,halfHeight:new x};break}return J[Q.id]=$,$}}}function cU(){let J={};return{get:function(Q){if(J[Q.id]!==void 0)return J[Q.id];let $;switch(Q.type){case"SunLight":case"DirectionalLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new a0};break;case"SpotLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new a0};break;case"PointLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new a0,shadowCameraNear:1,shadowCameraFar:1000};break}return J[Q.id]=$,$}}}var nU=0;function sU(J,Q){return(Q.castShadow?2:0)-(J.castShadow?2:0)+(Q.map?1:0)-(J.map?1:0)}function iU(J){let Q=new uU,$=cU(),W={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let U=0;U<9;U++)W.probe.push(new x);let Z=new x,K=new KJ,H=new KJ;function Y(U){let F=0,E=0,G=0;for(let p=0;p<9;p++)W.probe[p].set(0,0,0);let q=0,k=0,z=0,N=0,D=0,I=0,_=0,B=0,A=0,T=0,O=0,L=0,y=0,m=0;U.sort(sU);for(let p=0,t=U.length;p<t;p++){let P=U[p],c=P.color,o=P.intensity,v=P.distance,Z0=null;if(P.shadow&&P.shadow.map)if(P.shadow.map.texture.format===g9)Z0=P.shadow.map.texture;else Z0=P.shadow.map.depthTexture||P.shadow.map.texture;if(P.isAmbientLight)F+=c.r*o,E+=c.g*o,G+=c.b*o;else if(P.isLightProbe){for(let u=0;u<9;u++)W.probe[u].addScaledVector(P.sh.coefficients[u],o);m++}else if(P.isSunLight){let u=Q.get(P);if(u.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let a=P.shadow,Q0=$.get(P);Q0.shadowIntensity=a.intensity,Q0.shadowBias=a.bias,Q0.shadowNormalBias=a.normalBias,Q0.shadowRadius=a.radius,Q0.shadowMapSize.copy(a.mapSize).multiply(a.getFrameExtents()),W.sunShadow[k]=Q0,W.sunShadowMap[k]=Z0;let L0=a.getViewportCount();for(let i=0;i<L0;i++)W.sunShadowMatrix[z+i]=a.getMatrix(i),W.sunShadowCascade[z+i]=a._cascadeData[i];z+=L0,k++}W.sun[q]=u,q++}else if(P.isDirectionalLight){let u=Q.get(P);if(u.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let a=P.shadow,Q0=$.get(P);Q0.shadowIntensity=a.intensity,Q0.shadowBias=a.bias,Q0.shadowNormalBias=a.normalBias,Q0.shadowRadius=a.radius,Q0.shadowMapSize=a.mapSize,W.directionalShadow[N]=Q0,W.directionalShadowMap[N]=Z0,W.directionalShadowMatrix[N]=P.shadow.matrix,A++}W.directional[N]=u,N++}else if(P.isSpotLight){let u=Q.get(P);u.position.setFromMatrixPosition(P.matrixWorld),u.color.copy(c).multiplyScalar(o),u.distance=v,u.coneCos=Math.cos(P.angle),u.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),u.decay=P.decay,W.spot[I]=u;let a=P.shadow;if(P.map){if(W.spotLightMap[L]=P.map,L++,a.updateMatrices(P),P.castShadow)y++}if(W.spotLightMatrix[I]=a.matrix,P.castShadow){let Q0=$.get(P);Q0.shadowIntensity=a.intensity,Q0.shadowBias=a.bias,Q0.shadowNormalBias=a.normalBias,Q0.shadowRadius=a.radius,Q0.shadowMapSize=a.mapSize,W.spotShadow[I]=Q0,W.spotShadowMap[I]=Z0,O++}I++}else if(P.isRectAreaLight){let u=Q.get(P);u.color.copy(c).multiplyScalar(o),u.halfWidth.set(P.width*0.5,0,0),u.halfHeight.set(0,P.height*0.5,0),W.rectArea[_]=u,_++}else if(P.isPointLight){let u=Q.get(P);if(u.color.copy(P.color).multiplyScalar(P.intensity),u.distance=P.distance,u.decay=P.decay,P.castShadow){let a=P.shadow,Q0=$.get(P);Q0.shadowIntensity=a.intensity,Q0.shadowBias=a.bias,Q0.shadowNormalBias=a.normalBias,Q0.shadowRadius=a.radius,Q0.shadowMapSize=a.mapSize,Q0.shadowCameraNear=a.camera.near,Q0.shadowCameraFar=a.camera.far,W.pointShadow[D]=Q0,W.pointShadowMap[D]=Z0,W.pointShadowMatrix[D]=P.shadow.matrix,T++}W.point[D]=u,D++}else if(P.isHemisphereLight){let u=Q.get(P);u.skyColor.copy(P.color).multiplyScalar(o),u.groundColor.copy(P.groundColor).multiplyScalar(o),W.hemi[B]=u,B++}}if(_>0)if(J.has("OES_texture_float_linear")===!0)W.rectAreaLTC1=q0.LTC_FLOAT_1,W.rectAreaLTC2=q0.LTC_FLOAT_2;else W.rectAreaLTC1=q0.LTC_HALF_1,W.rectAreaLTC2=q0.LTC_HALF_2;W.ambient[0]=F,W.ambient[1]=E,W.ambient[2]=G;let S=W.hash;if(S.sunLength!==q||S.directionalLength!==N||S.pointLength!==D||S.spotLength!==I||S.rectAreaLength!==_||S.hemiLength!==B||S.numSunShadows!==k||S.numDirectionalShadows!==A||S.numPointShadows!==T||S.numSpotShadows!==O||S.numSpotMaps!==L||S.numLightProbes!==m)W.sun.length=q,W.directional.length=N,W.spot.length=I,W.rectArea.length=_,W.point.length=D,W.hemi.length=B,W.sunShadow.length=k,W.sunShadowMap.length=k,W.sunShadowMatrix.length=z,W.sunShadowCascade.length=z,W.directionalShadow.length=A,W.directionalShadowMap.length=A,W.directionalShadowMatrix.length=A,W.pointShadow.length=T,W.pointShadowMap.length=T,W.pointShadowMatrix.length=T,W.spotShadow.length=O,W.spotShadowMap.length=O,W.spotLightMatrix.length=O+L-y,W.spotLightMap.length=L,W.numSpotLightShadowsWithMaps=y,W.numLightProbes=m,S.sunLength=q,S.directionalLength=N,S.pointLength=D,S.spotLength=I,S.rectAreaLength=_,S.hemiLength=B,S.numSunShadows=k,S.numDirectionalShadows=A,S.numPointShadows=T,S.numSpotShadows=O,S.numSpotMaps=L,S.numLightProbes=m,W.version=nU++}function X(U,F){let E=0,G=0,q=0,k=0,z=0,N=0,D=F.matrixWorldInverse;for(let I=0,_=U.length;I<_;I++){let B=U[I];if(B.isSunLight){let A=W.sun[E];A.direction.setFromMatrixPosition(B.matrixWorld),A.direction.transformDirection(D),E++}else if(B.isDirectionalLight){let A=W.directional[G];A.direction.setFromMatrixPosition(B.matrixWorld),Z.setFromMatrixPosition(B.target.matrixWorld),A.direction.sub(Z),A.direction.transformDirection(D),G++}else if(B.isSpotLight){let A=W.spot[k];A.position.setFromMatrixPosition(B.matrixWorld),A.position.applyMatrix4(D),A.direction.setFromMatrixPosition(B.matrixWorld),Z.setFromMatrixPosition(B.target.matrixWorld),A.direction.sub(Z),A.direction.transformDirection(D),k++}else if(B.isRectAreaLight){let A=W.rectArea[z];A.position.setFromMatrixPosition(B.matrixWorld),A.position.applyMatrix4(D),H.identity(),K.copy(B.matrixWorld),K.premultiply(D),H.extractRotation(K),A.halfWidth.set(B.width*0.5,0,0),A.halfHeight.set(0,B.height*0.5,0),A.halfWidth.applyMatrix4(H),A.halfHeight.applyMatrix4(H),z++}else if(B.isPointLight){let A=W.point[q];A.position.setFromMatrixPosition(B.matrixWorld),A.position.applyMatrix4(D),q++}else if(B.isHemisphereLight){let A=W.hemi[N];A.direction.setFromMatrixPosition(B.matrixWorld),A.direction.transformDirection(D),N++}}}return{setup:Y,setupView:X,state:W}}function UZ(J){let Q=new iU(J),$=[],W=[],Z=[];function K(E){F.camera=E,$.length=0,W.length=0,Z.length=0}function H(E){if(E.isLightProbeGrid)Z.push(E);else $.push(E)}function Y(E){W.push(E)}function X(){Q.setup($),Z.sort((E,G)=>E.priority-G.priority||E.id-G.id)}function U(E){Q.setupView($,E)}let F={lightsArray:$,shadowsArray:W,lightProbeGridArray:Z,camera:null,lights:Q,transmissionRenderTarget:{},textureUnits:0};return{init:K,state:F,setupLights:X,setupLightsView:U,pushLight:H,pushShadow:Y}}function oU(J){let Q=new WeakMap;function $(Z,K=0){let H=Q.get(Z),Y;if(H===void 0)Y=new UZ(J),Q.set(Z,[Y]);else if(K>=H.length)Y=new UZ(J),H.push(Y);else Y=H[K];return Y}function W(){Q=new WeakMap}return{get:$,dispose:W}}var aU=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,rU=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,tU=[new x(1,0,0),new x(-1,0,0),new x(0,1,0),new x(0,-1,0),new x(0,0,1),new x(0,0,-1)],eU=[new x(0,-1,0),new x(0,-1,0),new x(0,0,1),new x(0,0,-1),new x(0,-1,0),new x(0,-1,0)],GZ=new KJ,g8=new x,oQ=new x;function JG(J,Q,$){let W=new U8,Z=new a0,K=new a0,H=new XJ,Y=new SQ,X=new jQ,U={},F=$.maxTextureSize,E={[N8]:jJ,[jJ]:N8,[tJ]:tJ},G=new O9({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new a0},radius:{value:4}},vertexShader:aU,fragmentShader:rU}),q=G.clone();q.defines.HORIZONTAL_PASS=1;let k=new bJ;k.setAttribute("position",new fJ(new Float32Array([-1,-1,0.5,3,-1,0.5,-1,3,0.5]),3));let z=new D9(k,G),N=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=_8;let D=this.type;this.render=function(T,O,L){if(N.enabled===!1)return;if(N.autoUpdate===!1&&N.needsUpdate===!1)return;if(T.length===0)return;if(this.type===g$)S0("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=_8;let y=J.getRenderTarget(),m=J.getActiveCubeFace(),S=J.getActiveMipmapLevel(),p=J.state;if(p.setBlending(b9),p.buffers.depth.getReversed()===!0)p.buffers.color.setClear(0,0,0,0);else p.buffers.color.setClear(1,1,1,1);p.buffers.depth.setTest(!0),p.setScissorTest(!1);let t=D!==this.type;if(t)O.traverse(function(P){if(P.material)if(Array.isArray(P.material))P.material.forEach((c)=>c.needsUpdate=!0);else P.material.needsUpdate=!0});for(let P=0,c=T.length;P<c;P++){let o=T[P],v=o.shadow;if(v===void 0){S0("WebGLShadowMap:",o,"has no shadow.");continue}if(v.autoUpdate===!1&&v.needsUpdate===!1)continue;Z.copy(v.mapSize);let Z0=v.getFrameExtents();if(Z.multiply(Z0),K.copy(v.mapSize),Z.x>F||Z.y>F){if(Z.x>F)K.x=Math.floor(F/Z0.x),Z.x=K.x*Z0.x,v.mapSize.x=K.x;if(Z.y>F)K.y=Math.floor(F/Z0.y),Z.y=K.y*Z0.y,v.mapSize.y=K.y}let u=J.state.buffers.depth.getReversed();if(v.camera._reversedDepth=u,v.map===null||t===!0){if(v.map!==null){if(v.map.depthTexture!==null)v.map.depthTexture.dispose(),v.map.depthTexture=null;v.map.dispose()}if(this.type===G8){if(o.isPointLight){S0("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}v.map=new mJ(Z.x,Z.y,{format:g9,type:J9,minFilter:pJ,magFilter:pJ,generateMipmaps:!1}),v.map.texture.name=o.name+".shadowMap",v.map.depthTexture=new w9(Z.x,Z.y,N9),v.map.depthTexture.name=o.name+".shadowMapDepth",v.map.depthTexture.format=F8,v.map.depthTexture.compareFunction=null,v.map.depthTexture.minFilter=I9,v.map.depthTexture.magFilter=I9}else{if(o.isPointLight)v.map=new u7(Z.x),v.map.depthTexture=new h7(Z.x,_9);else v.map=new mJ(Z.x,Z.y),v.map.depthTexture=new w9(Z.x,Z.y,_9);if(v.map.depthTexture.name=o.name+".shadowMap",v.map.depthTexture.format=F8,this.type===_8)v.map.depthTexture.compareFunction=u?RQ:OQ,v.map.depthTexture.minFilter=pJ,v.map.depthTexture.magFilter=pJ;else v.map.depthTexture.compareFunction=null,v.map.depthTexture.minFilter=I9,v.map.depthTexture.magFilter=I9}v.camera.updateProjectionMatrix()}if(v.map.isWebGLCubeRenderTarget!==!0&&(v.map.width!==Z.x||v.map.height!==Z.y))v.map.setSize(Z.x,Z.y);let a=v.map.isWebGLCubeRenderTarget?6:v.getViewportCount();if(o.isPointLight!==!0)v.updateMatrices(o,L);let Q0=(v.camera.layers.mask&4294967294)!==0?v.camera.layers:L.layers;for(let L0=0;L0<a;L0++){let i=v.getCamera(L0);if(o.isPointLight){let{camera:J0,matrix:R0}=v,P0=o.distance||J0.far;if(P0!==J0.far)J0.far=P0,J0.updateProjectionMatrix();g8.setFromMatrixPosition(o.matrixWorld),J0.position.copy(g8),oQ.copy(J0.position),oQ.add(tU[L0]),J0.up.copy(eU[L0]),J0.lookAt(oQ),J0.updateMatrixWorld(),R0.makeTranslation(-g8.x,-g8.y,-g8.z),GZ.multiplyMatrices(J0.projectionMatrix,J0.matrixWorldInverse),v._frustum.setFromProjectionMatrix(GZ,J0.coordinateSystem,J0.reversedDepth)}if(v.map.isWebGLCubeRenderTarget)J.setRenderTarget(v.map,L0),J.clear();else{if(L0===0)J.setRenderTarget(v.map),J.clear();let J0=v.getViewport(L0);H.set(K.x*J0.x,K.y*J0.y,K.x*J0.z,K.y*J0.w),p.viewport(H)}W=v.getFrustum(L0),B(O,L,i,o,Q0,this.type)}if(v.isPointLightShadow!==!0&&this.type===G8)I(v,L);v.needsUpdate=!1}D=this.type,N.needsUpdate=!1,J.setRenderTarget(y,m,S)};function I(T,O){let L=Q.update(z);if(G.defines.VSM_SAMPLES!==T.blurSamples)G.defines.VSM_SAMPLES=T.blurSamples,q.defines.VSM_SAMPLES=T.blurSamples,G.needsUpdate=!0,q.needsUpdate=!0;if(T.mapPass===null)T.mapPass=new mJ(Z.x,Z.y,{format:g9,type:J9});else if(T.mapPass.width!==T.map.width||T.mapPass.height!==T.map.height)T.mapPass.setSize(T.map.width,T.map.height);G.uniforms.shadow_pass.value=T.map.depthTexture,G.uniforms.resolution.value.set(T.map.width,T.map.height),G.uniforms.radius.value=T.radius,J.setRenderTarget(T.mapPass),J.clear(),J.renderBufferDirect(O,null,L,G,z,null),q.uniforms.shadow_pass.value=T.mapPass.texture,q.uniforms.resolution.value.set(T.map.width,T.map.height),q.uniforms.radius.value=T.radius,J.setRenderTarget(T.map),J.clear(),J.renderBufferDirect(O,null,L,q,z,null)}function _(T,O,L,y){let m=null,S=L.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(S!==void 0)m=S;else if(m=L.isPointLight===!0?X:Y,J.localClippingEnabled&&O.clipShadows===!0&&Array.isArray(O.clippingPlanes)&&O.clippingPlanes.length!==0||O.displacementMap&&O.displacementScale!==0||O.alphaMap&&O.alphaTest>0||O.map&&O.alphaTest>0||O.alphaToCoverage===!0){let p=m.uuid,t=O.uuid,P=U[p];if(P===void 0)P={},U[p]=P;let c=P[t];if(c===void 0)c=m.clone(),P[t]=c,O.addEventListener("dispose",A);m=c}if(m.visible=O.visible,m.wireframe=O.wireframe,y===G8)m.side=O.shadowSide!==null?O.shadowSide:O.side;else m.side=O.shadowSide!==null?O.shadowSide:E[O.side];if(m.alphaMap=O.alphaMap,m.alphaTest=O.alphaToCoverage===!0?0.5:O.alphaTest,m.map=O.map,m.clipShadows=O.clipShadows,m.clippingPlanes=O.clippingPlanes,m.clipIntersection=O.clipIntersection,m.displacementMap=O.displacementMap,m.displacementScale=O.displacementScale,m.displacementBias=O.displacementBias,m.wireframeLinewidth=O.wireframeLinewidth,m.linewidth=O.linewidth,L.isPointLight===!0&&m.isMeshDistanceMaterial===!0){let p=J.properties.get(m);p.light=L}return m}function B(T,O,L,y,m,S){if(T.visible===!1)return;if(T.layers.test(m)&&(T.isMesh||T.isLine||T.isPoints)){if((T.castShadow||T.receiveShadow&&S===G8)&&(!T.frustumCulled||T.intersectsFrustum(W))){T.modelViewMatrix.multiplyMatrices(L.matrixWorldInverse,T.matrixWorld);let P=Q.update(T),c=T.material;if(Array.isArray(c)){let o=P.groups;for(let v=0,Z0=o.length;v<Z0;v++){let u=o[v],a=c[u.materialIndex];if(a&&a.visible){let Q0=_(T,a,y,S);T.onBeforeShadow(J,T,O,L,P,Q0,u),J.renderBufferDirect(L,null,P,Q0,T,u),T.onAfterShadow(J,T,O,L,P,Q0,u)}}}else if(c.visible){let o=_(T,c,y,S);T.onBeforeShadow(J,T,O,L,P,o,null),J.renderBufferDirect(L,null,P,o,T,null),T.onAfterShadow(J,T,O,L,P,o,null)}}}let t=T.children;for(let P=0,c=t.length;P<c;P++)B(t[P],O,L,y,m,S)}function A(T){T.target.removeEventListener("dispose",A);for(let L in U){let y=U[L],m=T.target.uuid;if(m in y)y[m].dispose(),delete y[m]}}}function QG(J,Q){function $(){let C=!1,n=new XJ,d=null,$0=new XJ(0,0,0,0);return{setMask:function(W0){if(d!==W0&&!C)J.colorMask(W0,W0,W0,W0),d=W0},setLocked:function(W0){C=W0},setClear:function(W0,G0,C0,_0,F0){if(F0===!0)W0*=_0,G0*=_0,C0*=_0;if(n.set(W0,G0,C0,_0),$0.equals(n)===!1)J.clearColor(W0,G0,C0,_0),$0.copy(n)},reset:function(){C=!1,d=null,$0.set(-1,0,0,0)}}}function W(){let C=!1,n=!1,d=null,$0=null,W0=null;return{setReversed:function(G0){if(n!==G0){let C0=Q.get("EXT_clip_control");if(G0)C0.clipControlEXT(C0.LOWER_LEFT_EXT,C0.ZERO_TO_ONE_EXT);else C0.clipControlEXT(C0.LOWER_LEFT_EXT,C0.NEGATIVE_ONE_TO_ONE_EXT);n=G0;let _0=W0;W0=null,this.setClear(_0)}},getReversed:function(){return n},setTest:function(G0){if(G0)k0(J.DEPTH_TEST);else N0(J.DEPTH_TEST)},setMask:function(G0){if(d!==G0&&!C)J.depthMask(G0),d=G0},setFunc:function(G0){if(n)G0=hW[G0];if($0!==G0){switch(G0){case HW:J.depthFunc(J.NEVER);break;case YW:J.depthFunc(J.ALWAYS);break;case XW:J.depthFunc(J.LESS);break;case z6:J.depthFunc(J.LEQUAL);break;case UW:J.depthFunc(J.EQUAL);break;case GW:J.depthFunc(J.GEQUAL);break;case NW:J.depthFunc(J.GREATER);break;case EW:J.depthFunc(J.NOTEQUAL);break;default:J.depthFunc(J.LEQUAL)}$0=G0}},setLocked:function(G0){C=G0},setClear:function(G0){if(W0!==G0){if(W0=G0,n)G0=1-G0;J.clearDepth(G0)}},reset:function(){C=!1,d=null,$0=null,W0=null,n=!1}}}function Z(){let C=!1,n=null,d=null,$0=null,W0=null,G0=null,C0=null,_0=null,F0=null;return{setTest:function(T0){if(!C)if(T0)k0(J.STENCIL_TEST);else N0(J.STENCIL_TEST)},setMask:function(T0){if(n!==T0&&!C)J.stencilMask(T0),n=T0},setFunc:function(T0,g0,D0){if(d!==T0||$0!==g0||W0!==D0)J.stencilFunc(T0,g0,D0),d=T0,$0=g0,W0=D0},setOp:function(T0,g0,D0){if(G0!==T0||C0!==g0||_0!==D0)J.stencilOp(T0,g0,D0),G0=T0,C0=g0,_0=D0},setLocked:function(T0){C=T0},setClear:function(T0){if(F0!==T0)J.clearStencil(T0),F0=T0},reset:function(){C=!1,n=null,d=null,$0=null,W0=null,G0=null,C0=null,_0=null,F0=null}}}let K=new $,H=new W,Y=new Z,X={},U=new WeakMap,F={},E={},G={},q=new WeakMap,k=[],z=null,N=!1,D=null,I=null,_=null,B=null,A=null,T=null,O=null,L=new m0(0,0,0),y=0,m=!1,S=null,p=null,t=null,P=null,c=null,o=J.getParameter(J.MAX_COMBINED_TEXTURE_IMAGE_UNITS),v=!1,Z0=0,u=J.getParameter(J.VERSION);if(u.indexOf("WebGL")!==-1)Z0=parseFloat(/^WebGL (\d)/.exec(u)[1]),v=Z0>=1;else if(u.indexOf("OpenGL ES")!==-1)Z0=parseFloat(/^OpenGL ES (\d)/.exec(u)[1]),v=Z0>=2;let a=null,Q0={},L0=J.getParameter(J.SCISSOR_BOX),i=J.getParameter(J.VIEWPORT),J0=new XJ().fromArray(L0),R0=new XJ().fromArray(i);function P0(C,n,d,$0){let W0=new Uint8Array(4),G0=J.createTexture();J.bindTexture(C,G0),J.texParameteri(C,J.TEXTURE_MIN_FILTER,J.NEAREST),J.texParameteri(C,J.TEXTURE_MAG_FILTER,J.NEAREST);for(let C0=0;C0<d;C0++)if(C===J.TEXTURE_3D||C===J.TEXTURE_2D_ARRAY)J.texImage3D(n,0,J.RGBA,1,1,$0,0,J.RGBA,J.UNSIGNED_BYTE,W0);else J.texImage2D(n+C0,0,J.RGBA,1,1,0,J.RGBA,J.UNSIGNED_BYTE,W0);return G0}let w0={};w0[J.TEXTURE_2D]=P0(J.TEXTURE_2D,J.TEXTURE_2D,1),w0[J.TEXTURE_CUBE_MAP]=P0(J.TEXTURE_CUBE_MAP,J.TEXTURE_CUBE_MAP_POSITIVE_X,6),w0[J.TEXTURE_2D_ARRAY]=P0(J.TEXTURE_2D_ARRAY,J.TEXTURE_2D_ARRAY,1,1),w0[J.TEXTURE_3D]=P0(J.TEXTURE_3D,J.TEXTURE_3D,1,1),K.setClear(0,0,0,1),H.setClear(1),Y.setClear(0),k0(J.DEPTH_TEST),H.setFunc(z6),kJ(!1),ZJ(k6),k0(J.CULL_FACE),n0(b9);function k0(C){if(F[C]!==!0)J.enable(C),F[C]=!0}function N0(C){if(F[C]!==!1)J.disable(C),F[C]=!1}function M0(C,n){if(G[C]!==n){if(J.bindFramebuffer(C,n),G[C]=n,C===J.DRAW_FRAMEBUFFER)G[J.FRAMEBUFFER]=n;if(C===J.FRAMEBUFFER)G[J.DRAW_FRAMEBUFFER]=n;return!0}return!1}function B0(C,n){let d=k,$0=!1;if(C){if(d=q.get(n),d===void 0)d=[],q.set(n,d);let W0=C.textures;if(d.length!==W0.length||d[0]!==J.COLOR_ATTACHMENT0){for(let G0=0,C0=W0.length;G0<C0;G0++)d[G0]=J.COLOR_ATTACHMENT0+G0;d.length=W0.length,$0=!0}}else if(d[0]!==J.BACK)d[0]=J.BACK,$0=!0;if($0)J.drawBuffers(d)}function h0(C){if(z!==C)return J.useProgram(C),z=C,!0;return!1}let y0={[E8]:J.FUNC_ADD,[m$]:J.FUNC_SUBTRACT,[l$]:J.FUNC_REVERSE_SUBTRACT};y0[d$]=J.MIN,y0[u$]=J.MAX;let s0={[c$]:J.ZERO,[n$]:J.ONE,[s$]:J.SRC_COLOR,[o$]:J.SRC_ALPHA,[QW]:J.SRC_ALPHA_SATURATE,[e$]:J.DST_COLOR,[r$]:J.DST_ALPHA,[i$]:J.ONE_MINUS_SRC_COLOR,[a$]:J.ONE_MINUS_SRC_ALPHA,[JW]:J.ONE_MINUS_DST_COLOR,[t$]:J.ONE_MINUS_DST_ALPHA,[$W]:J.CONSTANT_COLOR,[WW]:J.ONE_MINUS_CONSTANT_COLOR,[ZW]:J.CONSTANT_ALPHA,[KW]:J.ONE_MINUS_CONSTANT_ALPHA};function n0(C,n,d,$0,W0,G0,C0,_0,F0,T0){if(C===b9){if(N===!0)N0(J.BLEND),N=!1;return}if(N===!1)k0(J.BLEND),N=!0;if(C!==p$){if(C!==D||T0!==m){if(I!==E8||A!==E8)J.blendEquation(J.FUNC_ADD),I=E8,A=E8;if(T0)switch(C){case P8:J.blendFuncSeparate(J.ONE,J.ONE_MINUS_SRC_ALPHA,J.ONE,J.ONE_MINUS_SRC_ALPHA);break;case L6:J.blendFunc(J.ONE,J.ONE);break;case V6:J.blendFuncSeparate(J.ZERO,J.ONE_MINUS_SRC_COLOR,J.ZERO,J.ONE);break;case B6:J.blendFuncSeparate(J.DST_COLOR,J.ONE_MINUS_SRC_ALPHA,J.ZERO,J.ONE);break;default:v0("WebGLState: Invalid blending: ",C);break}else switch(C){case P8:J.blendFuncSeparate(J.SRC_ALPHA,J.ONE_MINUS_SRC_ALPHA,J.ONE,J.ONE_MINUS_SRC_ALPHA);break;case L6:J.blendFuncSeparate(J.SRC_ALPHA,J.ONE,J.ONE,J.ONE);break;case V6:v0("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case B6:v0("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:v0("WebGLState: Invalid blending: ",C);break}_=null,B=null,T=null,O=null,L.set(0,0,0),y=0,D=C,m=T0}return}if(W0=W0||n,G0=G0||d,C0=C0||$0,n!==I||W0!==A)J.blendEquationSeparate(y0[n],y0[W0]),I=n,A=W0;if(d!==_||$0!==B||G0!==T||C0!==O)J.blendFuncSeparate(s0[d],s0[$0],s0[G0],s0[C0]),_=d,B=$0,T=G0,O=C0;if(_0.equals(L)===!1||F0!==y)J.blendColor(_0.r,_0.g,_0.b,F0),L.copy(_0),y=F0;D=C,m=!1}function UJ(C,n){C.side===tJ?N0(J.CULL_FACE):k0(J.CULL_FACE);let d=C.side===jJ;if(n)d=!d;kJ(d),C.blending===P8&&C.transparent===!1?n0(b9):n0(C.blending,C.blendEquation,C.blendSrc,C.blendDst,C.blendEquationAlpha,C.blendSrcAlpha,C.blendDstAlpha,C.blendColor,C.blendAlpha,C.premultipliedAlpha),H.setFunc(C.depthFunc),H.setTest(C.depthTest),H.setMask(C.depthWrite),K.setMask(C.colorWrite);let $0=C.stencilWrite;if(Y.setTest($0),$0)Y.setMask(C.stencilWriteMask),Y.setFunc(C.stencilFunc,C.stencilRef,C.stencilFuncMask),Y.setOp(C.stencilFail,C.stencilZFail,C.stencilZPass);FJ(C.polygonOffset,C.polygonOffsetFactor,C.polygonOffsetUnits),C.alphaToCoverage===!0?k0(J.SAMPLE_ALPHA_TO_COVERAGE):N0(J.SAMPLE_ALPHA_TO_COVERAGE)}function kJ(C){if(S!==C){if(C)J.frontFace(J.CW);else J.frontFace(J.CCW);S=C}}function ZJ(C){if(C!==b$){if(k0(J.CULL_FACE),C!==p)if(C===k6)J.cullFace(J.BACK);else if(C===x$)J.cullFace(J.FRONT);else J.cullFace(J.FRONT_AND_BACK)}else N0(J.CULL_FACE);p=C}function YJ(C){if(C!==t){if(v)J.lineWidth(C);t=C}}function FJ(C,n,d){if(C){if(k0(J.POLYGON_OFFSET_FILL),P!==n||c!==d){if(P=n,c=d,H.getReversed())n=-n,d=-d;J.polygonOffset(n,d)}}else N0(J.POLYGON_OFFSET_FILL)}function TJ(C){if(C)k0(J.SCISSOR_TEST);else N0(J.SCISSOR_TEST)}function dJ(C){if(C===void 0)C=J.TEXTURE0+o-1;if(a!==C)J.activeTexture(C),a=C}function j(C,n,d){if(d===void 0)if(a===null)d=J.TEXTURE0+o-1;else d=a;let $0=Q0[d];if($0===void 0)$0={type:void 0,texture:void 0},Q0[d]=$0;if($0.type!==C||$0.texture!==n){if(a!==d)J.activeTexture(d),a=d;J.bindTexture(C,n||w0[C]),$0.type=C,$0.texture=n}}function uJ(){let C=Q0[a];if(C!==void 0&&C.type!==void 0)J.bindTexture(C.type,null),C.type=void 0,C.texture=void 0}function t0(){try{J.compressedTexImage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function DJ(){try{J.compressedTexImage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function E0(){try{J.texSubImage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function $J(){try{J.texSubImage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function j0(){try{J.compressedTexSubImage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function b0(){try{J.compressedTexSubImage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function VJ(){try{J.texStorage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function V(){try{J.texStorage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function R(){try{J.texImage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function f(){try{J.texImage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function e(C){if(E[C]!==void 0)return E[C];else return J.getParameter(C)}function r(C,n){if(E[C]!==n)J.pixelStorei(C,n),E[C]=n}function K0(C){if(J0.equals(C)===!1)J.scissor(C.x,C.y,C.z,C.w),J0.copy(C)}function X0(C){if(R0.equals(C)===!1)J.viewport(C.x,C.y,C.z,C.w),R0.copy(C)}function l(C,n){let d=U.get(n);if(d===void 0)d=new WeakMap,U.set(n,d);let $0=d.get(C);if($0===void 0)$0=J.getUniformBlockIndex(n,C.name),J.uniformBlockBinding(n,$0,$0),d.set(C,$0)}function s(C,n,d){let W0=U.get(n).get(C);if(X[W0]!==d)J.bindBufferBase(J.UNIFORM_BUFFER,W0,d),X[W0]=d}function H0(){J.disable(J.BLEND),J.disable(J.CULL_FACE),J.disable(J.DEPTH_TEST),J.disable(J.POLYGON_OFFSET_FILL),J.disable(J.SCISSOR_TEST),J.disable(J.STENCIL_TEST),J.disable(J.SAMPLE_ALPHA_TO_COVERAGE),J.blendEquation(J.FUNC_ADD),J.blendFunc(J.ONE,J.ZERO),J.blendFuncSeparate(J.ONE,J.ZERO,J.ONE,J.ZERO),J.blendColor(0,0,0,0),J.colorMask(!0,!0,!0,!0),J.clearColor(0,0,0,0),J.depthMask(!0),J.depthFunc(J.LESS),H.setReversed(!1),J.clearDepth(1),J.stencilMask(4294967295),J.stencilFunc(J.ALWAYS,0,4294967295),J.stencilOp(J.KEEP,J.KEEP,J.KEEP),J.clearStencil(0),J.cullFace(J.BACK),J.frontFace(J.CCW),J.polygonOffset(0,0),J.activeTexture(J.TEXTURE0),J.bindFramebuffer(J.FRAMEBUFFER,null),J.bindFramebuffer(J.DRAW_FRAMEBUFFER,null),J.bindFramebuffer(J.READ_FRAMEBUFFER,null),J.useProgram(null),J.lineWidth(1),J.scissor(0,0,J.canvas.width,J.canvas.height),J.viewport(0,0,J.canvas.width,J.canvas.height),J.pixelStorei(J.PACK_ALIGNMENT,4),J.pixelStorei(J.UNPACK_ALIGNMENT,4),J.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,!1),J.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),J.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,J.BROWSER_DEFAULT_WEBGL),J.pixelStorei(J.PACK_ROW_LENGTH,0),J.pixelStorei(J.PACK_SKIP_PIXELS,0),J.pixelStorei(J.PACK_SKIP_ROWS,0),J.pixelStorei(J.UNPACK_ROW_LENGTH,0),J.pixelStorei(J.UNPACK_IMAGE_HEIGHT,0),J.pixelStorei(J.UNPACK_SKIP_PIXELS,0),J.pixelStorei(J.UNPACK_SKIP_ROWS,0),J.pixelStorei(J.UNPACK_SKIP_IMAGES,0),F={},E={},a=null,Q0={},G={},X={},q=new WeakMap,k=[],z=null,N=!1,D=null,I=null,_=null,B=null,A=null,T=null,O=null,L=new m0(0,0,0),y=0,m=!1,S=null,p=null,t=null,P=null,c=null,J0.set(0,0,J.canvas.width,J.canvas.height),R0.set(0,0,J.canvas.width,J.canvas.height),K.reset(),H.reset(),Y.reset()}return{buffers:{color:K,depth:H,stencil:Y},enable:k0,disable:N0,bindFramebuffer:M0,drawBuffers:B0,useProgram:h0,setBlending:n0,setMaterial:UJ,setFlipSided:kJ,setCullFace:ZJ,setLineWidth:YJ,setPolygonOffset:FJ,setScissorTest:TJ,activeTexture:dJ,bindTexture:j,unbindTexture:uJ,compressedTexImage2D:t0,compressedTexImage3D:DJ,texImage2D:R,texImage3D:f,pixelStorei:r,getParameter:e,updateUBOMapping:l,uniformBlockBinding:s,texStorage2D:VJ,texStorage3D:V,texSubImage2D:E0,texSubImage3D:$J,compressedTexSubImage2D:j0,compressedTexSubImage3D:b0,scissor:K0,viewport:X0,reset:H0}}function $G(J,Q,$,W,Z,K,H){let Y=Q.has("WEBGL_multisampled_render_to_texture")?Q.get("WEBGL_multisampled_render_to_texture"):null,X=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),U=new a0,F=new WeakMap,E=new Set,G,q=new WeakMap,k=new Set,z=new FinalizationRegistry((V)=>k.delete(V)),N=!1;try{N=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch(V){}function D(V,R){return N?new OffscreenCanvas(V,R):A8("canvas")}function I(V,R,f){let e=1,r=VJ(V);if(r.width>f||r.height>f)e=f/Math.max(r.width,r.height);if(e<1)if(typeof HTMLImageElement<"u"&&V instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&V instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&V instanceof ImageBitmap||typeof VideoFrame<"u"&&V instanceof VideoFrame){let K0=Math.floor(e*r.width),X0=Math.floor(e*r.height);if(G===void 0)G=D(K0,X0);let l=R?D(K0,X0):G;return l.width=K0,l.height=X0,l.getContext("2d").drawImage(V,0,0,K0,X0),S0("WebGLRenderer: Texture has been resized from ("+r.width+"x"+r.height+") to ("+K0+"x"+X0+")."),l}else{if("data"in V)S0("WebGLRenderer: Image in DataTexture is too big ("+r.width+"x"+r.height+").");return V}return V}function _(V){return V.generateMipmaps}function B(V){J.generateMipmap(V)}function A(V){if(V.isWebGLCubeRenderTarget)return J.TEXTURE_CUBE_MAP;if(V.isWebGL3DRenderTarget)return J.TEXTURE_3D;if(V.isWebGLArrayRenderTarget||V.isCompressedArrayTexture)return J.TEXTURE_2D_ARRAY;return J.TEXTURE_2D}function T(V,R,f,e,r,K0=!1){if(V!==null){if(J[V]!==void 0)return J[V];S0("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+V+"'")}let X0;if(e){if(X0=Q.get("EXT_texture_norm16"),!X0)S0("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension")}let l=R;if(R===J.RED){if(f===J.FLOAT)l=J.R32F;if(f===J.HALF_FLOAT)l=J.R16F;if(f===J.UNSIGNED_BYTE)l=J.R8;if(f===J.UNSIGNED_SHORT&&X0)l=X0.R16_EXT;if(f===J.SHORT&&X0)l=X0.R16_SNORM_EXT}if(R===J.RED_INTEGER){if(f===J.UNSIGNED_BYTE)l=J.R8UI;if(f===J.UNSIGNED_SHORT)l=J.R16UI;if(f===J.UNSIGNED_INT)l=J.R32UI;if(f===J.BYTE)l=J.R8I;if(f===J.SHORT)l=J.R16I;if(f===J.INT)l=J.R32I}if(R===J.RG){if(f===J.FLOAT)l=J.RG32F;if(f===J.HALF_FLOAT)l=J.RG16F;if(f===J.UNSIGNED_BYTE)l=J.RG8;if(f===J.UNSIGNED_SHORT&&X0)l=X0.RG16_EXT;if(f===J.SHORT&&X0)l=X0.RG16_SNORM_EXT}if(R===J.RG_INTEGER){if(f===J.UNSIGNED_BYTE)l=J.RG8UI;if(f===J.UNSIGNED_SHORT)l=J.RG16UI;if(f===J.UNSIGNED_INT)l=J.RG32UI;if(f===J.BYTE)l=J.RG8I;if(f===J.SHORT)l=J.RG16I;if(f===J.INT)l=J.RG32I}if(R===J.RGB_INTEGER){if(f===J.UNSIGNED_BYTE)l=J.RGB8UI;if(f===J.UNSIGNED_SHORT)l=J.RGB16UI;if(f===J.UNSIGNED_INT)l=J.RGB32UI;if(f===J.BYTE)l=J.RGB8I;if(f===J.SHORT)l=J.RGB16I;if(f===J.INT)l=J.RGB32I}if(R===J.RGBA_INTEGER){if(f===J.UNSIGNED_BYTE)l=J.RGBA8UI;if(f===J.UNSIGNED_SHORT)l=J.RGBA16UI;if(f===J.UNSIGNED_INT)l=J.RGBA32UI;if(f===J.BYTE)l=J.RGBA8I;if(f===J.SHORT)l=J.RGBA16I;if(f===J.INT)l=J.RGBA32I}if(R===J.RGB){if(f===J.UNSIGNED_SHORT&&X0)l=X0.RGB16_EXT;if(f===J.SHORT&&X0)l=X0.RGB16_SNORM_EXT;if(f===J.UNSIGNED_INT_5_9_9_9_REV)l=J.RGB9_E5;if(f===J.UNSIGNED_INT_10F_11F_11F_REV)l=J.R11F_G11F_B10F}if(R===J.RGBA){let s=K0?DQ:u0.getTransfer(r);if(f===J.FLOAT)l=J.RGBA32F;if(f===J.HALF_FLOAT)l=J.RGBA16F;if(f===J.UNSIGNED_BYTE)l=s===QJ?J.SRGB8_ALPHA8:J.RGBA8;if(f===J.UNSIGNED_SHORT&&X0)l=X0.RGBA16_EXT;if(f===J.SHORT&&X0)l=X0.RGBA16_SNORM_EXT;if(f===J.UNSIGNED_SHORT_4_4_4_4)l=J.RGBA4;if(f===J.UNSIGNED_SHORT_5_5_5_1)l=J.RGB5_A1}if(l===J.R16F||l===J.R32F||l===J.RG16F||l===J.RG32F||l===J.RGBA16F||l===J.RGBA32F)Q.get("EXT_color_buffer_float");return l}function O(V,R){let f;if(V){if(R===null||R===_9||R===x9)f=J.DEPTH24_STENCIL8;else if(R===N9)f=J.DEPTH32F_STENCIL8;else if(R===T8)f=J.DEPTH24_STENCIL8,S0("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")}else if(R===null||R===_9||R===x9)f=J.DEPTH_COMPONENT24;else if(R===N9)f=J.DEPTH_COMPONENT32F;else if(R===T8)f=J.DEPTH_COMPONENT16;return f}function L(V,R){if(_(V)===!0||V.isFramebufferTexture&&V.minFilter!==I9&&V.minFilter!==pJ)return Math.log2(Math.max(R.width,R.height))+1;else if(V.mipmaps.length>0)return V.mipmaps.length;else if(V.isCompressedTexture&&Array.isArray(V.image))return R.mipmaps.length;else return 1}function y(V){let R=new WeakRef(V);W.get(V).__ref=R,k.add(R),z.register(V,R,R)}function m(V){let R=W.get(V).__ref;if(R===void 0)return;k.delete(R),z.unregister(R)}function S(V){t(V.target)}function p(V){P(V.target)}function t(V){if(V.removeEventListener("dispose",S),m(V),o(V),V.isVideoTexture)F.delete(V);if(V.isHTMLTexture)E.delete(V)}function P(V){V.removeEventListener("dispose",p),m(V),Z0(V)}function c(){for(let V of k){let R=V.deref();if(R===void 0)continue;if(R.isRenderTarget===!0)P(R);else t(R)}k.clear(),E.clear()}function o(V){let R=W.get(V);if(R.__webglInit===void 0)return;let f=V.source,e=q.get(f);if(e){let r=e[R.__cacheKey];if(r.usedTimes--,r.usedTimes===0)v(V);if(Object.keys(e).length===0)q.delete(f)}W.remove(V)}function v(V){let R=W.get(V);J.deleteTexture(R.__webglTexture);let f=V.source,e=q.get(f);delete e[R.__cacheKey],H.memory.textures--}function Z0(V){let R=W.get(V);if(R.__depthDisposeCallback)R.__depthDisposeCallback();let f=V.depthTexture;if(f&&f.renderTarget===V)t(f);if(V.isWebGLCubeRenderTarget)for(let r=0;r<6;r++){if(Array.isArray(R.__webglFramebuffer[r]))for(let K0=0;K0<R.__webglFramebuffer[r].length;K0++)J.deleteFramebuffer(R.__webglFramebuffer[r][K0]);else J.deleteFramebuffer(R.__webglFramebuffer[r]);if(R.__webglDepthbuffer)J.deleteRenderbuffer(R.__webglDepthbuffer[r])}else{if(Array.isArray(R.__webglFramebuffer))for(let r=0;r<R.__webglFramebuffer.length;r++)J.deleteFramebuffer(R.__webglFramebuffer[r]);else J.deleteFramebuffer(R.__webglFramebuffer);if(R.__webglDepthbuffer)J.deleteRenderbuffer(R.__webglDepthbuffer);if(R.__webglMultisampledFramebuffer)J.deleteFramebuffer(R.__webglMultisampledFramebuffer);if(R.__webglColorRenderbuffer){for(let r=0;r<R.__webglColorRenderbuffer.length;r++)if(R.__webglColorRenderbuffer[r])J.deleteRenderbuffer(R.__webglColorRenderbuffer[r])}if(R.__webglDepthRenderbuffer)J.deleteRenderbuffer(R.__webglDepthRenderbuffer)}let e=V.textures;for(let r=0,K0=e.length;r<K0;r++){let X0=W.get(e[r]);if(X0.__webglTexture)J.deleteTexture(X0.__webglTexture),H.memory.textures--;W.remove(e[r])}W.remove(V)}let u=0;function a(){u=0}function Q0(){return u}function L0(V){u=V}function i(){let V=u;if(V>=Z.maxTextures)S0("WebGLTextures: Trying to use "+(V+1)+" texture units while this GPU supports only "+Z.maxTextures);return u+=1,V}function J0(V){let R=[];return R.push(V.wrapS),R.push(V.wrapT),R.push(V.wrapR||0),R.push(V.magFilter),R.push(V.minFilter),R.push(V.anisotropy),R.push(V.internalFormat),R.push(V.format),R.push(V.type),R.push(V.generateMipmaps),R.push(V.mipmapsAutoUpdate),R.push(V.premultiplyAlpha),R.push(V.flipY),R.push(V.unpackAlignment),R.push(V.colorSpace),R.join()}function R0(V,R){let f=W.get(V);if(V.isVideoTexture)j0(V);if(V.isRenderTargetTexture===!1&&V.isExternalTexture!==!0&&V.version>0&&f.__version!==V.version){let e=V.image;if(e===null)S0("WebGLRenderer: Texture marked for update but no image data found.");else if(e.complete===!1)S0("WebGLRenderer: Texture marked for update but image is incomplete");else{UJ(f,V,R);return}}else if(V.isExternalTexture)f.__webglTexture=V.sourceTexture?V.sourceTexture:null;$.bindTexture(J.TEXTURE_2D,f.__webglTexture,J.TEXTURE0+R)}function P0(V,R){let f=W.get(V);if(V.isRenderTargetTexture===!1&&V.version>0&&f.__version!==V.version){UJ(f,V,R);return}else if(V.isExternalTexture)f.__webglTexture=V.sourceTexture?V.sourceTexture:null;$.bindTexture(J.TEXTURE_2D_ARRAY,f.__webglTexture,J.TEXTURE0+R)}function w0(V,R){let f=W.get(V);if(V.isRenderTargetTexture===!1&&V.version>0&&f.__version!==V.version){UJ(f,V,R);return}$.bindTexture(J.TEXTURE_3D,f.__webglTexture,J.TEXTURE0+R)}function k0(V,R){let f=W.get(V);if(V.version>0&&f.__version!==V.version){kJ(f,V,R);return}$.bindTexture(J.TEXTURE_CUBE_MAP,f.__webglTexture,J.TEXTURE0+R)}let N0={[OW]:J.REPEAT,[L7]:J.CLAMP_TO_EDGE,[RW]:J.MIRRORED_REPEAT},M0={[I9]:J.NEAREST,[MW]:J.NEAREST_MIPMAP_NEAREST,[w8]:J.NEAREST_MIPMAP_LINEAR,[pJ]:J.LINEAR,[V7]:J.LINEAR_MIPMAP_NEAREST,[A9]:J.LINEAR_MIPMAP_LINEAR},B0={[CW]:J.NEVER,[MQ]:J.ALWAYS,[wW]:J.LESS,[OQ]:J.LEQUAL,[TW]:J.EQUAL,[RQ]:J.GEQUAL,[SW]:J.GREATER,[jW]:J.NOTEQUAL};function h0(V,R){if(R.type===N9&&Q.has("OES_texture_float_linear")===!1&&(R.magFilter===pJ||R.magFilter===V7||R.magFilter===w8||R.magFilter===A9||R.minFilter===pJ||R.minFilter===V7||R.minFilter===w8||R.minFilter===A9))S0("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.");if(J.texParameteri(V,J.TEXTURE_WRAP_S,N0[R.wrapS]),J.texParameteri(V,J.TEXTURE_WRAP_T,N0[R.wrapT]),V===J.TEXTURE_3D||V===J.TEXTURE_2D_ARRAY)J.texParameteri(V,J.TEXTURE_WRAP_R,N0[R.wrapR]);if(J.texParameteri(V,J.TEXTURE_MAG_FILTER,M0[R.magFilter]),J.texParameteri(V,J.TEXTURE_MIN_FILTER,M0[R.minFilter]),R.compareFunction)J.texParameteri(V,J.TEXTURE_COMPARE_MODE,J.COMPARE_REF_TO_TEXTURE),J.texParameteri(V,J.TEXTURE_COMPARE_FUNC,B0[R.compareFunction]);if(Q.has("EXT_texture_filter_anisotropic")===!0){if(R.magFilter===I9)return;if(R.minFilter!==w8&&R.minFilter!==A9)return;if(R.type===N9&&Q.has("OES_texture_float_linear")===!1)return;if(R.anisotropy>1||W.get(R).__currentAnisotropy){let f=Q.get("EXT_texture_filter_anisotropic");J.texParameterf(V,f.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(R.anisotropy,Z.getMaxAnisotropy())),W.get(R).__currentAnisotropy=R.anisotropy}}}function y0(V,R){let f=!1;if(V.__webglInit===void 0)V.__webglInit=!0,R.addEventListener("dispose",S),y(R);let e=R.source,r=q.get(e);if(r===void 0)r={},q.set(e,r);let K0=J0(R);if(K0!==V.__cacheKey){if(r[K0]===void 0)r[K0]={texture:J.createTexture(),usedTimes:0},H.memory.textures++,f=!0;r[K0].usedTimes++;let X0=r[V.__cacheKey];if(X0!==void 0){if(r[V.__cacheKey].usedTimes--,X0.usedTimes===0)v(R)}V.__cacheKey=K0,V.__webglTexture=r[K0].texture}return f}function s0(V,R,f){return Math.floor(Math.floor(V/f)/R)}function n0(V,R,f,e){let K0=V.updateRanges;if(K0.length===0)$.texSubImage2D(J.TEXTURE_2D,0,0,0,R.width,R.height,f,e,R.data);else{K0.sort((C,n)=>C.start-n.start);let X0=0;for(let C=1;C<K0.length;C++){let n=K0[X0],d=K0[C],$0=n.start+n.count,W0=s0(d.start,R.width,4),G0=s0(n.start,R.width,4);if(d.start<=$0+1&&W0===G0&&s0(d.start+d.count-1,R.width,4)===W0)n.count=Math.max(n.count,d.start+d.count-n.start);else++X0,K0[X0]=d}K0.length=X0+1;let l=$.getParameter(J.UNPACK_ROW_LENGTH),s=$.getParameter(J.UNPACK_SKIP_PIXELS),H0=$.getParameter(J.UNPACK_SKIP_ROWS);$.pixelStorei(J.UNPACK_ROW_LENGTH,R.width);for(let C=0,n=K0.length;C<n;C++){let d=K0[C],$0=Math.floor(d.start/4),W0=Math.ceil(d.count/4),G0=$0%R.width,C0=Math.floor($0/R.width),_0=W0,F0=1;$.pixelStorei(J.UNPACK_SKIP_PIXELS,G0),$.pixelStorei(J.UNPACK_SKIP_ROWS,C0),$.texSubImage2D(J.TEXTURE_2D,0,G0,C0,_0,1,f,e,R.data)}V.clearUpdateRanges(),$.pixelStorei(J.UNPACK_ROW_LENGTH,l),$.pixelStorei(J.UNPACK_SKIP_PIXELS,s),$.pixelStorei(J.UNPACK_SKIP_ROWS,H0)}}function UJ(V,R,f){let e=J.TEXTURE_2D;if(R.isDataArrayTexture||R.isCompressedArrayTexture)e=J.TEXTURE_2D_ARRAY;if(R.isData3DTexture)e=J.TEXTURE_3D;let r=y0(V,R),K0=R.source;$.bindTexture(e,V.__webglTexture,J.TEXTURE0+f);let X0=W.get(K0);if(K0.version!==X0.__version||r===!0){if($.activeTexture(J.TEXTURE0+f),(typeof ImageBitmap<"u"&&R.image instanceof ImageBitmap)===!1){let F0=u0.getPrimaries(u0.workingColorSpace),T0=R.colorSpace===p9?null:u0.getPrimaries(R.colorSpace),g0=R.colorSpace===p9||F0===T0?J.NONE:J.BROWSER_DEFAULT_WEBGL;$.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,R.flipY),$.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,R.premultiplyAlpha),$.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,g0)}$.pixelStorei(J.UNPACK_ALIGNMENT,R.unpackAlignment);let s=I(R.image,!1,Z.maxTextureSize);s=b0(R,s);let H0=K.convert(R.format,R.colorSpace),C=K.convert(R.type),n=T(R.internalFormat,H0,C,R.normalized,R.colorSpace,R.isVideoTexture);h0(e,R);let d,$0=R.mipmaps,W0=R.isVideoTexture!==!0,G0=X0.__version===void 0||r===!0,C0=K0.dataReady,_0=L(R,s);if(R.isDepthTexture){if(n=O(R.format===P9,R.type),G0)if(W0)$.texStorage2D(J.TEXTURE_2D,1,n,s.width,s.height);else $.texImage2D(J.TEXTURE_2D,0,n,s.width,s.height,0,H0,C,null)}else if(R.isDataTexture)if($0.length>0){if(W0&&G0)$.texStorage2D(J.TEXTURE_2D,_0,n,$0[0].width,$0[0].height);for(let F0=0,T0=$0.length;F0<T0;F0++)if(d=$0[F0],W0){if(C0)$.texSubImage2D(J.TEXTURE_2D,F0,0,0,d.width,d.height,H0,C,d.data)}else $.texImage2D(J.TEXTURE_2D,F0,n,d.width,d.height,0,H0,C,d.data);R.generateMipmaps=!1}else if(W0){if(G0)$.texStorage2D(J.TEXTURE_2D,_0,n,s.width,s.height);if(C0)n0(R,s,H0,C)}else $.texImage2D(J.TEXTURE_2D,0,n,s.width,s.height,0,H0,C,s.data);else if(R.isCompressedTexture)if(R.isCompressedArrayTexture){if(W0&&G0)$.texStorage3D(J.TEXTURE_2D_ARRAY,_0,n,$0[0].width,$0[0].height,s.depth);for(let F0=0,T0=$0.length;F0<T0;F0++)if(d=$0[F0],R.format!==E9)if(H0!==null)if(W0){if(C0)if(R.layerUpdates.size>0){let g0=sQ(d.width,d.height,R.format,R.type);for(let D0 of R.layerUpdates){let e0=d.data.subarray(D0*g0/d.data.BYTES_PER_ELEMENT,(D0+1)*g0/d.data.BYTES_PER_ELEMENT);$.compressedTexSubImage3D(J.TEXTURE_2D_ARRAY,F0,0,0,D0,d.width,d.height,1,H0,e0)}}else $.compressedTexSubImage3D(J.TEXTURE_2D_ARRAY,F0,0,0,0,d.width,d.height,s.depth,H0,d.data)}else $.compressedTexImage3D(J.TEXTURE_2D_ARRAY,F0,n,d.width,d.height,s.depth,0,d.data,0,0);else S0("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else if(W0){if(C0)$.texSubImage3D(J.TEXTURE_2D_ARRAY,F0,0,0,0,d.width,d.height,s.depth,H0,C,d.data)}else $.texImage3D(J.TEXTURE_2D_ARRAY,F0,n,d.width,d.height,s.depth,0,H0,C,d.data);if(R.layerUpdates.size>0)R.clearLayerUpdates()}else{if(W0&&G0)$.texStorage2D(J.TEXTURE_2D,_0,n,$0[0].width,$0[0].height);for(let F0=0,T0=$0.length;F0<T0;F0++)if(d=$0[F0],R.format!==E9)if(H0!==null)if(W0){if(C0)$.compressedTexSubImage2D(J.TEXTURE_2D,F0,0,0,d.width,d.height,H0,d.data)}else $.compressedTexImage2D(J.TEXTURE_2D,F0,n,d.width,d.height,0,d.data);else S0("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else if(W0){if(C0)$.texSubImage2D(J.TEXTURE_2D,F0,0,0,d.width,d.height,H0,C,d.data)}else $.texImage2D(J.TEXTURE_2D,F0,n,d.width,d.height,0,H0,C,d.data)}else if(R.isDataArrayTexture)if(W0){if(G0)$.texStorage3D(J.TEXTURE_2D_ARRAY,_0,n,s.width,s.height,s.depth);if(C0)if(R.layerUpdates.size>0){let F0=sQ(s.width,s.height,R.format,R.type);for(let T0 of R.layerUpdates){let g0=s.data.subarray(T0*F0/s.data.BYTES_PER_ELEMENT,(T0+1)*F0/s.data.BYTES_PER_ELEMENT);$.texSubImage3D(J.TEXTURE_2D_ARRAY,0,0,0,T0,s.width,s.height,1,H0,C,g0)}R.clearLayerUpdates()}else $.texSubImage3D(J.TEXTURE_2D_ARRAY,0,0,0,0,s.width,s.height,s.depth,H0,C,s.data)}else $.texImage3D(J.TEXTURE_2D_ARRAY,0,n,s.width,s.height,s.depth,0,H0,C,s.data);else if(R.isData3DTexture)if(W0){if(G0)$.texStorage3D(J.TEXTURE_3D,_0,n,s.width,s.height,s.depth);if(C0)$.texSubImage3D(J.TEXTURE_3D,0,0,0,0,s.width,s.height,s.depth,H0,C,s.data)}else $.texImage3D(J.TEXTURE_3D,0,n,s.width,s.height,s.depth,0,H0,C,s.data);else if(R.isFramebufferTexture){if(G0)if(W0)$.texStorage2D(J.TEXTURE_2D,_0,n,s.width,s.height);else{let{width:F0,height:T0}=s;for(let g0=0;g0<_0;g0++)$.texImage2D(J.TEXTURE_2D,g0,n,F0,T0,0,H0,C,null),F0>>=1,T0>>=1}}else if(R.isHTMLTexture){if("texElementImage2D"in J){let F0=J.canvas;if(!F0.hasAttribute("layoutsubtree"))F0.setAttribute("layoutsubtree","true");if(s.parentNode!==F0){F0.appendChild(s),E.add(R),F0.onpaint=(T0)=>{let g0=T0.changedElements;for(let D0 of E)if(g0.includes(D0.image))D0.needsUpdate=!0},F0.requestPaint();return}if(J.texElementImage2D.length===3)J.texElementImage2D(J.TEXTURE_2D,J.RGBA8,s);else{let{RGBA:g0,RGBA:D0,UNSIGNED_BYTE:e0}=J;J.texElementImage2D(J.TEXTURE_2D,0,g0,D0,e0,s)}J.texParameteri(J.TEXTURE_2D,J.TEXTURE_MIN_FILTER,J.LINEAR),J.texParameteri(J.TEXTURE_2D,J.TEXTURE_WRAP_S,J.CLAMP_TO_EDGE),J.texParameteri(J.TEXTURE_2D,J.TEXTURE_WRAP_T,J.CLAMP_TO_EDGE)}}else if($0.length>0){if(W0&&G0){let F0=VJ($0[0]);$.texStorage2D(J.TEXTURE_2D,_0,n,F0.width,F0.height)}for(let F0=0,T0=$0.length;F0<T0;F0++)if(d=$0[F0],W0){if(C0)$.texSubImage2D(J.TEXTURE_2D,F0,0,0,H0,C,d)}else $.texImage2D(J.TEXTURE_2D,F0,n,H0,C,d);R.generateMipmaps=!1}else if(W0){if(G0){let F0=VJ(s);$.texStorage2D(J.TEXTURE_2D,_0,n,F0.width,F0.height)}if(C0)$.texSubImage2D(J.TEXTURE_2D,0,0,0,H0,C,s)}else $.texImage2D(J.TEXTURE_2D,0,n,H0,C,s);if(_(R)&&R.mipmapsAutoUpdate===!0)B(e);if(X0.__version=K0.version,R.onUpdate)R.onUpdate(R)}V.__version=R.version}function kJ(V,R,f){if(R.image.length!==6)return;let e=y0(V,R),r=R.source;$.bindTexture(J.TEXTURE_CUBE_MAP,V.__webglTexture,J.TEXTURE0+f);let K0=W.get(r);if(r.version!==K0.__version||e===!0){$.activeTexture(J.TEXTURE0+f);let X0=u0.getPrimaries(u0.workingColorSpace),l=R.colorSpace===p9?null:u0.getPrimaries(R.colorSpace),s=R.colorSpace===p9||X0===l?J.NONE:J.BROWSER_DEFAULT_WEBGL;$.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,R.flipY),$.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,R.premultiplyAlpha),$.pixelStorei(J.UNPACK_ALIGNMENT,R.unpackAlignment),$.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,s);let H0=R.isCompressedTexture||R.image[0].isCompressedTexture,C=R.image[0]&&R.image[0].isDataTexture,n=[];for(let D0=0;D0<6;D0++){if(!H0&&!C)n[D0]=I(R.image[D0],!0,Z.maxCubemapSize);else n[D0]=C?R.image[D0].image:R.image[D0];n[D0]=b0(R,n[D0])}let d=n[0],$0=K.convert(R.format,R.colorSpace),W0=K.convert(R.type),G0=T(R.internalFormat,$0,W0,R.normalized,R.colorSpace),C0=R.isVideoTexture!==!0,_0=K0.__version===void 0||e===!0,F0=r.dataReady,T0=L(R,d);h0(J.TEXTURE_CUBE_MAP,R);let g0;if(R.isDepthTexture){if(G0=O(R.format===P9,R.type),_0)if(C0)$.texStorage2D(J.TEXTURE_CUBE_MAP,1,G0,d.width,d.height);else for(let D0=0;D0<6;D0++)$.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,G0,d.width,d.height,0,$0,W0,null)}else if(H0){if(C0&&_0)$.texStorage2D(J.TEXTURE_CUBE_MAP,T0,G0,d.width,d.height);for(let D0=0;D0<6;D0++){g0=n[D0].mipmaps;for(let e0=0;e0<g0.length;e0++){let OJ=g0[e0];if(R.format!==E9)if($0!==null)if(C0){if(F0)$.compressedTexSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,e0,0,0,OJ.width,OJ.height,$0,OJ.data)}else $.compressedTexImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,e0,G0,OJ.width,OJ.height,0,OJ.data);else S0("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()");else if(C0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,e0,0,0,OJ.width,OJ.height,$0,W0,OJ.data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,e0,G0,OJ.width,OJ.height,0,$0,W0,OJ.data)}}}else{if(g0=R.mipmaps,C0&&_0){if(g0.length>0)T0++;let D0=VJ(n[0]);$.texStorage2D(J.TEXTURE_CUBE_MAP,T0,G0,D0.width,D0.height)}for(let D0=0;D0<6;D0++)if(C){if(C0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,0,0,n[D0].width,n[D0].height,$0,W0,n[D0].data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,G0,n[D0].width,n[D0].height,0,$0,W0,n[D0].data);for(let e0=0;e0<g0.length;e0++){let W9=g0[e0].image[D0].image;if(C0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,e0+1,0,0,W9.width,W9.height,$0,W0,W9.data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,e0+1,G0,W9.width,W9.height,0,$0,W0,W9.data)}}else{if(C0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,0,0,$0,W0,n[D0])}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,G0,$0,W0,n[D0]);for(let e0=0;e0<g0.length;e0++){let OJ=g0[e0];if(C0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,e0+1,0,0,$0,W0,OJ.image[D0])}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,e0+1,G0,$0,W0,OJ.image[D0])}}}if(_(R)&&R.mipmapsAutoUpdate===!0)B(J.TEXTURE_CUBE_MAP);if(K0.__version=r.version,R.onUpdate)R.onUpdate(R)}V.__version=R.version}function ZJ(V,R,f,e,r,K0){let X0=K.convert(f.format,f.colorSpace),l=K.convert(f.type),s=T(f.internalFormat,X0,l,f.normalized,f.colorSpace),H0=W.get(R),C=W.get(f);if(C.__renderTarget=R,!H0.__hasExternalTextures){let n=Math.max(1,R.width>>K0),d=Math.max(1,R.height>>K0);if(r===J.TEXTURE_3D||r===J.TEXTURE_2D_ARRAY)$.texImage3D(r,K0,s,n,d,R.depth,0,X0,l,null);else $.texImage2D(r,K0,s,n,d,0,X0,l,null)}if($.bindFramebuffer(J.FRAMEBUFFER,V),$J(R))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,e,r,C.__webglTexture,0,E0(R));else if(r===J.TEXTURE_2D||r>=J.TEXTURE_CUBE_MAP_POSITIVE_X&&r<=J.TEXTURE_CUBE_MAP_NEGATIVE_Z)J.framebufferTexture2D(J.FRAMEBUFFER,e,r,C.__webglTexture,K0);$.bindFramebuffer(J.FRAMEBUFFER,null)}function YJ(V,R,f){if(J.bindRenderbuffer(J.RENDERBUFFER,V),R.depthBuffer){let e=R.depthTexture,r=e&&e.isDepthTexture?e.type:null,K0=O(R.stencilBuffer,r),X0=R.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;if($J(R))Y.renderbufferStorageMultisampleEXT(J.RENDERBUFFER,E0(R),K0,R.width,R.height);else if(f)J.renderbufferStorageMultisample(J.RENDERBUFFER,E0(R),K0,R.width,R.height);else J.renderbufferStorage(J.RENDERBUFFER,K0,R.width,R.height);J.framebufferRenderbuffer(J.FRAMEBUFFER,X0,J.RENDERBUFFER,V)}else{let e=R.textures;for(let r=0;r<e.length;r++){let K0=e[r],X0=K.convert(K0.format,K0.colorSpace),l=K.convert(K0.type),s=T(K0.internalFormat,X0,l,K0.normalized,K0.colorSpace);if($J(R))Y.renderbufferStorageMultisampleEXT(J.RENDERBUFFER,E0(R),s,R.width,R.height);else if(f)J.renderbufferStorageMultisample(J.RENDERBUFFER,E0(R),s,R.width,R.height);else J.renderbufferStorage(J.RENDERBUFFER,s,R.width,R.height)}}J.bindRenderbuffer(J.RENDERBUFFER,null)}function FJ(V,R,f){let e=R.isWebGLCubeRenderTarget===!0;if($.bindFramebuffer(J.FRAMEBUFFER,V),!(R.depthTexture&&R.depthTexture.isDepthTexture))throw Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let r=W.get(R.depthTexture);r.__renderTarget=R;let K0=e?R.depthTexture.image[0]:R.depthTexture.image;if(!r.__webglTexture||K0.width!==R.width||K0.height!==R.height)K0.width=R.width,K0.height=R.height,R.depthTexture.needsUpdate=!0;if(e)k0(R.depthTexture,0);else R0(R.depthTexture,0);let X0=r.__webglTexture,l=E0(R),s=e?J.TEXTURE_CUBE_MAP_POSITIVE_X+f:J.TEXTURE_2D,H0=R.depthTexture.format===P9?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;if(R.depthTexture.format===F8)if($J(R))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,H0,s,X0,0,l);else J.framebufferTexture2D(J.FRAMEBUFFER,H0,s,X0,0);else if(R.depthTexture.format===P9)if($J(R))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,H0,s,X0,0,l);else J.framebufferTexture2D(J.FRAMEBUFFER,H0,s,X0,0);else throw Error("THREE.WebGLTextures: Unknown depthTexture format.")}function TJ(V){let R=W.get(V),f=V.isWebGLCubeRenderTarget===!0;if(R.__boundDepthTexture!==V.depthTexture){let e=V.depthTexture;if(R.__depthDisposeCallback)R.__depthDisposeCallback();if(e){let r=()=>{delete R.__boundDepthTexture,delete R.__depthDisposeCallback,e.removeEventListener("dispose",r)};e.addEventListener("dispose",r),R.__depthDisposeCallback=r}R.__boundDepthTexture=e}if(V.depthTexture&&!R.__autoAllocateDepthBuffer)if(f)for(let e=0;e<6;e++)FJ(R.__webglFramebuffer[e],V,e);else if(V.texture.mipmaps.length>0)FJ(R.__webglFramebuffer[0],V,0);else FJ(R.__webglFramebuffer,V,0);else if(f){R.__webglDepthbuffer=[];for(let e=0;e<6;e++)if($.bindFramebuffer(J.FRAMEBUFFER,R.__webglFramebuffer[e]),R.__webglDepthbuffer[e]===void 0)R.__webglDepthbuffer[e]=J.createRenderbuffer(),YJ(R.__webglDepthbuffer[e],V,!1);else{let r=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,K0=R.__webglDepthbuffer[e];J.bindRenderbuffer(J.RENDERBUFFER,K0),J.framebufferRenderbuffer(J.FRAMEBUFFER,r,J.RENDERBUFFER,K0)}}else{if(V.texture.mipmaps.length>0)$.bindFramebuffer(J.FRAMEBUFFER,R.__webglFramebuffer[0]);else $.bindFramebuffer(J.FRAMEBUFFER,R.__webglFramebuffer);if(R.__webglDepthbuffer===void 0)R.__webglDepthbuffer=J.createRenderbuffer(),YJ(R.__webglDepthbuffer,V,!1);else{let r=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,K0=R.__webglDepthbuffer;J.bindRenderbuffer(J.RENDERBUFFER,K0),J.framebufferRenderbuffer(J.FRAMEBUFFER,r,J.RENDERBUFFER,K0)}}$.bindFramebuffer(J.FRAMEBUFFER,null)}function dJ(V,R,f){let e=W.get(V);if(R!==void 0)ZJ(e.__webglFramebuffer,V,V.texture,J.COLOR_ATTACHMENT0,J.TEXTURE_2D,0);if(f!==void 0)TJ(V)}function j(V){let R=V.texture,f=W.get(V),e=W.get(R);V.addEventListener("dispose",p),y(V);let r=V.textures,K0=V.isWebGLCubeRenderTarget===!0,X0=r.length>1;if(!X0){if(e.__webglTexture===void 0)e.__webglTexture=J.createTexture();e.__version=R.version,H.memory.textures++}if(K0){f.__webglFramebuffer=[];for(let l=0;l<6;l++)if(R.mipmaps.length>0){f.__webglFramebuffer[l]=[];for(let s=0;s<R.mipmaps.length;s++)f.__webglFramebuffer[l][s]=J.createFramebuffer()}else f.__webglFramebuffer[l]=J.createFramebuffer()}else{if(R.mipmaps.length>0){f.__webglFramebuffer=[];for(let l=0;l<R.mipmaps.length;l++)f.__webglFramebuffer[l]=J.createFramebuffer()}else f.__webglFramebuffer=J.createFramebuffer();if(X0)for(let l=0,s=r.length;l<s;l++){let H0=W.get(r[l]);if(H0.__webglTexture===void 0)H0.__webglTexture=J.createTexture(),H.memory.textures++}if(V.samples>0&&$J(V)===!1){f.__webglMultisampledFramebuffer=J.createFramebuffer(),f.__webglColorRenderbuffer=[],$.bindFramebuffer(J.FRAMEBUFFER,f.__webglMultisampledFramebuffer);for(let l=0;l<r.length;l++){let s=r[l];f.__webglColorRenderbuffer[l]=J.createRenderbuffer(),J.bindRenderbuffer(J.RENDERBUFFER,f.__webglColorRenderbuffer[l]);let H0=K.convert(s.format,s.colorSpace),C=K.convert(s.type),n=T(s.internalFormat,H0,C,s.normalized,s.colorSpace,V.isXRRenderTarget===!0),d=E0(V);J.renderbufferStorageMultisample(J.RENDERBUFFER,d,n,V.width,V.height),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+l,J.RENDERBUFFER,f.__webglColorRenderbuffer[l])}if(J.bindRenderbuffer(J.RENDERBUFFER,null),V.depthBuffer)f.__webglDepthRenderbuffer=J.createRenderbuffer(),YJ(f.__webglDepthRenderbuffer,V,!0);$.bindFramebuffer(J.FRAMEBUFFER,null)}}if(K0){$.bindTexture(J.TEXTURE_CUBE_MAP,e.__webglTexture),h0(J.TEXTURE_CUBE_MAP,R);for(let l=0;l<6;l++)if(R.mipmaps.length>0)for(let s=0;s<R.mipmaps.length;s++)ZJ(f.__webglFramebuffer[l][s],V,R,J.COLOR_ATTACHMENT0,J.TEXTURE_CUBE_MAP_POSITIVE_X+l,s);else ZJ(f.__webglFramebuffer[l],V,R,J.COLOR_ATTACHMENT0,J.TEXTURE_CUBE_MAP_POSITIVE_X+l,0);if(_(R))B(J.TEXTURE_CUBE_MAP);else if(R.mipmaps.length>0)J.texParameteri(J.TEXTURE_CUBE_MAP,J.TEXTURE_MAX_LEVEL,R.mipmaps.length-1);$.unbindTexture()}else if(X0){for(let l=0,s=r.length;l<s;l++){let H0=r[l],C=W.get(H0),n=J.TEXTURE_2D;if(V.isWebGL3DRenderTarget||V.isWebGLArrayRenderTarget)n=V.isWebGL3DRenderTarget?J.TEXTURE_3D:J.TEXTURE_2D_ARRAY;if($.bindTexture(n,C.__webglTexture),h0(n,H0),ZJ(f.__webglFramebuffer,V,H0,J.COLOR_ATTACHMENT0+l,n,0),_(H0))B(n)}$.unbindTexture()}else{let l=J.TEXTURE_2D;if(V.isWebGL3DRenderTarget||V.isWebGLArrayRenderTarget)l=V.isWebGL3DRenderTarget?J.TEXTURE_3D:J.TEXTURE_2D_ARRAY;if($.bindTexture(l,e.__webglTexture),h0(l,R),R.mipmaps.length>0)for(let s=0;s<R.mipmaps.length;s++)ZJ(f.__webglFramebuffer[s],V,R,J.COLOR_ATTACHMENT0,l,s);else ZJ(f.__webglFramebuffer,V,R,J.COLOR_ATTACHMENT0,l,0);if(_(R))B(l);else if(R.mipmaps.length>0)J.texParameteri(l,J.TEXTURE_MAX_LEVEL,R.mipmaps.length-1);$.unbindTexture()}if(V.depthBuffer)TJ(V)}function uJ(V){let R=V.textures;for(let f=0,e=R.length;f<e;f++){let r=R[f];if(_(r)&&r.mipmapsAutoUpdate===!0){let K0=A(V),X0=W.get(r).__webglTexture;$.bindTexture(K0,X0),B(K0),$.unbindTexture()}}}let t0=[];function DJ(V){if(V.samples>0){if($J(V)===!1){let{textures:R,width:f,height:e}=V,r=J.COLOR_BUFFER_BIT,K0=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,X0=W.get(V),l=R.length>1;if(l)for(let H0=0;H0<R.length;H0++)$.bindFramebuffer(J.FRAMEBUFFER,X0.__webglMultisampledFramebuffer),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+H0,J.RENDERBUFFER,null),$.bindFramebuffer(J.FRAMEBUFFER,X0.__webglFramebuffer),J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0+H0,J.TEXTURE_2D,null,0);if($.bindFramebuffer(J.READ_FRAMEBUFFER,X0.__webglMultisampledFramebuffer),V.texture.mipmaps.length>0)$.bindFramebuffer(J.DRAW_FRAMEBUFFER,X0.__webglFramebuffer[0]);else $.bindFramebuffer(J.DRAW_FRAMEBUFFER,X0.__webglFramebuffer);for(let H0=0;H0<R.length;H0++){if(V.resolveDepthBuffer){if(V.depthBuffer)r|=J.DEPTH_BUFFER_BIT;if(V.stencilBuffer&&V.resolveStencilBuffer)r|=J.STENCIL_BUFFER_BIT}if(l){J.framebufferRenderbuffer(J.READ_FRAMEBUFFER,J.COLOR_ATTACHMENT0,J.RENDERBUFFER,X0.__webglColorRenderbuffer[H0]);let C=W.get(R[H0]).__webglTexture;J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0,J.TEXTURE_2D,C,0)}if(J.blitFramebuffer(0,0,f,e,0,0,f,e,r,J.NEAREST),X===!0){if(t0.length=0,t0.push(J.COLOR_ATTACHMENT0+H0),V.depthBuffer&&V.storeMultisampledDepthBuffer===!1)t0.push(K0);J.invalidateFramebuffer(J.READ_FRAMEBUFFER,t0)}}if($.bindFramebuffer(J.READ_FRAMEBUFFER,null),$.bindFramebuffer(J.DRAW_FRAMEBUFFER,null),l)for(let H0=0;H0<R.length;H0++){$.bindFramebuffer(J.FRAMEBUFFER,X0.__webglMultisampledFramebuffer),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+H0,J.RENDERBUFFER,X0.__webglColorRenderbuffer[H0]);let C=W.get(R[H0]).__webglTexture;$.bindFramebuffer(J.FRAMEBUFFER,X0.__webglFramebuffer),J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0+H0,J.TEXTURE_2D,C,0)}$.bindFramebuffer(J.DRAW_FRAMEBUFFER,X0.__webglMultisampledFramebuffer)}else if(V.depthBuffer&&V.storeMultisampledDepthBuffer===!1&&X){let R=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;J.invalidateFramebuffer(J.DRAW_FRAMEBUFFER,[R])}}}function E0(V){return Math.min(Z.maxSamples,V.samples)}function $J(V){let R=W.get(V);return V.samples>0&&Q.has("WEBGL_multisampled_render_to_texture")===!0&&R.__useRenderToTexture!==!1}function j0(V){let R=H.render.frame;if(F.get(V)!==R)F.set(V,R),V.update()}function b0(V,R){let{colorSpace:f,format:e,type:r}=V;if(V.isCompressedTexture===!0||V.isVideoTexture===!0)return R;if(f!==FQ&&f!==p9)if(u0.getTransfer(f)===QJ){if(e!==E9||r!==oJ)S0("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.")}else v0("WebGLTextures: Unsupported texture color space:",f);return R}function VJ(V){if(typeof HTMLImageElement<"u"&&V instanceof HTMLImageElement)U.width=V.naturalWidth||V.width,U.height=V.naturalHeight||V.height;else if(typeof VideoFrame<"u"&&V instanceof VideoFrame)U.width=V.displayWidth,U.height=V.displayHeight;else U.width=V.width,U.height=V.height;return U}this.allocateTextureUnit=i,this.resetTextureUnits=a,this.getTextureUnits=Q0,this.setTextureUnits=L0,this.setTexture2D=R0,this.setTexture2DArray=P0,this.setTexture3D=w0,this.setTextureCube=k0,this.rebindTextures=dJ,this.setupRenderTarget=j,this.updateRenderTargetMipmap=uJ,this.updateMultisampleRenderTarget=DJ,this.setupDepthRenderbuffer=TJ,this.setupFrameBufferTexture=ZJ,this.useMultisampledRTT=$J,this.dispose=c}function WG(J,Q){function $(W,Z=p9){let K,H=u0.getTransfer(Z);if(W===oJ)return J.UNSIGNED_BYTE;if(W===j6)return J.UNSIGNED_SHORT_4_4_4_4;if(W===y6)return J.UNSIGNED_SHORT_5_5_5_1;if(W===VW)return J.UNSIGNED_INT_5_9_9_9_REV;if(W===BW)return J.UNSIGNED_INT_10F_11F_11F_REV;if(W===kW)return J.BYTE;if(W===LW)return J.SHORT;if(W===T8)return J.UNSIGNED_SHORT;if(W===S6)return J.INT;if(W===_9)return J.UNSIGNED_INT;if(W===N9)return J.FLOAT;if(W===J9)return J.HALF_FLOAT;if(W===zW)return J.ALPHA;if(W===IW)return J.RGB;if(W===E9)return J.RGBA;if(W===F8)return J.DEPTH_COMPONENT;if(W===P9)return J.DEPTH_STENCIL;if(W===AW)return J.RED;if(W===v6)return J.RED_INTEGER;if(W===g9)return J.RG;if(W===f6)return J.RG_INTEGER;if(W===h6)return J.RGBA_INTEGER;if(W===B7||W===z7||W===I7||W===A7)if(H===QJ)if(K=Q.get("WEBGL_compressed_texture_s3tc_srgb"),K!==null){if(W===B7)return K.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(W===z7)return K.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(W===I7)return K.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(W===A7)return K.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(K=Q.get("WEBGL_compressed_texture_s3tc"),K!==null){if(W===B7)return K.COMPRESSED_RGB_S3TC_DXT1_EXT;if(W===z7)return K.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(W===I7)return K.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(W===A7)return K.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(W===b6||W===x6||W===g6||W===p6)if(K=Q.get("WEBGL_compressed_texture_pvrtc"),K!==null){if(W===b6)return K.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(W===x6)return K.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(W===g6)return K.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(W===p6)return K.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(W===m6||W===l6||W===d6||W===u6||W===c6||W===_7||W===n6)if(K=Q.get("WEBGL_compressed_texture_etc"),K!==null){if(W===m6||W===l6)return H===QJ?K.COMPRESSED_SRGB8_ETC2:K.COMPRESSED_RGB8_ETC2;if(W===d6)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:K.COMPRESSED_RGBA8_ETC2_EAC;if(W===u6)return K.COMPRESSED_R11_EAC;if(W===c6)return K.COMPRESSED_SIGNED_R11_EAC;if(W===_7)return K.COMPRESSED_RG11_EAC;if(W===n6)return K.COMPRESSED_SIGNED_RG11_EAC}else return null;if(W===s6||W===i6||W===o6||W===a6||W===r6||W===t6||W===e6||W===JQ||W===QQ||W===$Q||W===WQ||W===ZQ||W===KQ||W===HQ)if(K=Q.get("WEBGL_compressed_texture_astc"),K!==null){if(W===s6)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:K.COMPRESSED_RGBA_ASTC_4x4_KHR;if(W===i6)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:K.COMPRESSED_RGBA_ASTC_5x4_KHR;if(W===o6)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:K.COMPRESSED_RGBA_ASTC_5x5_KHR;if(W===a6)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:K.COMPRESSED_RGBA_ASTC_6x5_KHR;if(W===r6)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:K.COMPRESSED_RGBA_ASTC_6x6_KHR;if(W===t6)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:K.COMPRESSED_RGBA_ASTC_8x5_KHR;if(W===e6)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:K.COMPRESSED_RGBA_ASTC_8x6_KHR;if(W===JQ)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:K.COMPRESSED_RGBA_ASTC_8x8_KHR;if(W===QQ)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:K.COMPRESSED_RGBA_ASTC_10x5_KHR;if(W===$Q)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:K.COMPRESSED_RGBA_ASTC_10x6_KHR;if(W===WQ)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:K.COMPRESSED_RGBA_ASTC_10x8_KHR;if(W===ZQ)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:K.COMPRESSED_RGBA_ASTC_10x10_KHR;if(W===KQ)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:K.COMPRESSED_RGBA_ASTC_12x10_KHR;if(W===HQ)return H===QJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:K.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(W===YQ||W===XQ||W===UQ)if(K=Q.get("EXT_texture_compression_bptc"),K!==null){if(W===YQ)return H===QJ?K.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:K.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(W===XQ)return K.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(W===UQ)return K.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(W===GQ||W===NQ||W===P7||W===EQ)if(K=Q.get("EXT_texture_compression_rgtc"),K!==null){if(W===GQ)return K.COMPRESSED_RED_RGTC1_EXT;if(W===NQ)return K.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(W===P7)return K.COMPRESSED_RED_GREEN_RGTC2_EXT;if(W===EQ)return K.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;if(W===x9)return J.UNSIGNED_INT_24_8;return J[W]!==void 0?J[W]:null}return{convert:$}}var ZG=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,KG=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class _Z{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(J,Q){if(this.texture===null){let $=new b7(J.texture);if(J.depthNear!==Q.depthNear||J.depthFar!==Q.depthFar)this.depthNear=J.depthNear,this.depthFar=J.depthFar;this.texture=$}}getMesh(J){if(this.texture!==null){if(this.mesh===null){let Q=J.cameras[0].viewport,$=new O9({vertexShader:ZG,fragmentShader:KG,uniforms:{depthColor:{value:this.texture},depthWidth:{value:Q.z},depthHeight:{value:Q.w}}});this.mesh=new D9(new b8(20,20),$)}}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class PZ extends q9{constructor(J,Q){super();let $=this,W=null,Z=1,K=null,H="local-floor",Y=1,X=null,U=null,F=null,E=null,G=null,q=null,k=typeof XRWebGLBinding<"u",z=new _Z,N={},D=Q.getContextAttributes(),I=null,_=null,B=[],A=[],T=new a0,O=null,L=null,y=new SJ;y.viewport=new XJ;let m=new SJ;m.viewport=new XJ;let S=[y,m],p=new uQ,t=null,P=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(i){let J0=B[i];if(J0===void 0)J0=new y8,B[i]=J0;return J0.getTargetRaySpace()},this.getControllerGrip=function(i){let J0=B[i];if(J0===void 0)J0=new y8,B[i]=J0;return J0.getGripSpace()},this.getHand=function(i){let J0=B[i];if(J0===void 0)J0=new y8,B[i]=J0;return J0.getHandSpace()};function c(i){let J0=A.indexOf(i.inputSource);if(J0===-1)return;let R0=B[J0];if(R0!==void 0)R0.update(i.inputSource,i.frame,X||K),R0.dispatchEvent({type:i.type,data:i.inputSource})}function o(){W.removeEventListener("select",c),W.removeEventListener("selectstart",c),W.removeEventListener("selectend",c),W.removeEventListener("squeeze",c),W.removeEventListener("squeezestart",c),W.removeEventListener("squeezeend",c),W.removeEventListener("end",o),W.removeEventListener("inputsourceschange",v);for(let i=0;i<B.length;i++){let J0=A[i];if(J0===null)continue;A[i]=null,B[i].disconnect(J0)}t=null,P=null,z.reset();for(let i in N)delete N[i];if(J.setRenderTarget(I),G=null,E=null,F=null,W=null,_=null,L0.stop(),$.isPresenting=!1,J.setPixelRatio(O),J.setSize(T.width,T.height,!1),L!==null){let i=L.camera;i.fov=L.fov,i.zoom=L.zoom,i.updateProjectionMatrix(),L=null}$.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(i){if(Z=i,$.isPresenting===!0)S0("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(i){if(H=i,$.isPresenting===!0)S0("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return X||K},this.setReferenceSpace=function(i){X=i},this.getBaseLayer=function(){return E!==null?E:G},this.getBinding=function(){if(F===null&&k)F=new XRWebGLBinding(W,Q);return F},this.getFrame=function(){return q},this.getSession=function(){return W},this.setSession=async function(i){if(W=i,W!==null){if(I=J.getRenderTarget(),W.addEventListener("select",c),W.addEventListener("selectstart",c),W.addEventListener("selectend",c),W.addEventListener("squeeze",c),W.addEventListener("squeezestart",c),W.addEventListener("squeezeend",c),W.addEventListener("end",o),W.addEventListener("inputsourceschange",v),D.xrCompatible!==!0)await Q.makeXRCompatible();if(O=J.getPixelRatio(),J.getSize(T),!(k&&("createProjectionLayer"in XRWebGLBinding.prototype))){let R0={antialias:D.antialias,alpha:!0,depth:D.depth,stencil:D.stencil,framebufferScaleFactor:Z};G=new XRWebGLLayer(W,Q,R0),W.updateRenderState({baseLayer:G}),J.setPixelRatio(1),J.setSize(G.framebufferWidth,G.framebufferHeight,!1),_=new mJ(G.framebufferWidth,G.framebufferHeight,{format:E9,type:oJ,colorSpace:J.outputColorSpace,stencilBuffer:D.stencil,resolveDepthBuffer:G.ignoreDepthValues===!1,resolveStencilBuffer:G.ignoreDepthValues===!1,storeMultisampledDepthBuffer:G.ignoreDepthValues===!1,storeMultisampledStencilBuffer:G.ignoreDepthValues===!1})}else{let R0=null,P0=null,w0=null;if(D.depth)w0=D.stencil?Q.DEPTH24_STENCIL8:Q.DEPTH_COMPONENT24,R0=D.stencil?P9:F8,P0=D.stencil?x9:_9;let k0={colorFormat:Q.RGBA8,depthFormat:w0,scaleFactor:Z};F=this.getBinding(),E=F.createProjectionLayer(k0),W.updateRenderState({layers:[E]}),J.setPixelRatio(1),J.setSize(E.textureWidth,E.textureHeight,!1),_=new mJ(E.textureWidth,E.textureHeight,{format:E9,type:oJ,depthTexture:new w9(E.textureWidth,E.textureHeight,P0,void 0,void 0,void 0,void 0,void 0,void 0,R0),stencilBuffer:D.stencil,colorSpace:J.outputColorSpace,samples:D.antialias?4:0,resolveDepthBuffer:E.ignoreDepthValues===!1,resolveStencilBuffer:E.ignoreDepthValues===!1,storeMultisampledDepthBuffer:E.ignoreDepthValues===!1,storeMultisampledStencilBuffer:E.ignoreDepthValues===!1})}_.isXRRenderTarget=!0,this.setFoveation(Y),X=null,K=await W.requestReferenceSpace(H),L0.setContext(W),L0.start(),$.isPresenting=!0,$.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(W!==null)return W.environmentBlendMode},this.getDepthTexture=function(){return z.getDepthTexture()};function v(i){for(let J0=0;J0<i.removed.length;J0++){let R0=i.removed[J0],P0=A.indexOf(R0);if(P0>=0)A[P0]=null,B[P0].disconnect(R0)}for(let J0=0;J0<i.added.length;J0++){let R0=i.added[J0],P0=A.indexOf(R0);if(P0===-1){for(let k0=0;k0<B.length;k0++)if(k0>=A.length){A.push(R0),P0=k0;break}else if(A[k0]===null){A[k0]=R0,P0=k0;break}if(P0===-1)break}let w0=B[P0];if(w0)w0.connect(R0)}}function Z0(i,J0){if(J0===null)i.matrixWorld.copy(i.matrix);else i.matrixWorld.multiplyMatrices(J0.matrixWorld,i.matrix);i.matrixWorldInverse.copy(i.matrixWorld).invert()}this.updateCamera=function(i){if(W===null)return;let{near:J0,far:R0}=i;if(z.texture!==null){if(z.depthNear>0)J0=z.depthNear;if(z.depthFar>0)R0=z.depthFar}if(p.near=m.near=y.near=J0,p.far=m.far=y.far=R0,t!==p.near||P!==p.far)W.updateRenderState({depthNear:p.near,depthFar:p.far}),t=p.near,P=p.far;p.layers.mask=i.layers.mask|6,y.layers.mask=p.layers.mask&-5,m.layers.mask=p.layers.mask&-3;let P0=i.parent,w0=p.cameras;Z0(p,P0);for(let k0=0;k0<w0.length;k0++)Z0(w0[k0],P0);if(p.projectionMatrix.copy(y.projectionMatrix),p.projectionMatrixInverse.copy(y.projectionMatrixInverse),L===null&&i.isPerspectiveCamera)L={camera:i,fov:i.fov,zoom:i.zoom};u(i,p,P0)};function u(i,J0,R0){if(R0===null)i.matrix.copy(J0.matrixWorld);else i.matrix.copy(R0.matrixWorld),i.matrix.invert(),i.matrix.multiply(J0.matrixWorld);if(i.matrix.decompose(i.position,i.quaternion,i.scale),i.updateMatrixWorld(!0),i.projectionMatrix.copy(J0.projectionMatrix),i.projectionMatrixInverse.copy(J0.projectionMatrixInverse),i.isPerspectiveCamera)i.fov=D7*2*Math.atan(1/i.projectionMatrix.elements[5]),i.zoom=1}this.getCamera=function(){return p},this.getFoveation=function(){if(E===null&&G===null)return;return Y},this.setFoveation=function(i){if(Y=i,E!==null)E.fixedFoveation=i;if(G!==null&&G.fixedFoveation!==void 0)G.fixedFoveation=i},this.hasDepthSensing=function(){return z.texture!==null},this.getDepthSensingMesh=function(){return z.getMesh(p)},this.getCameraTexture=function(i){return N[i]};let a=null;function Q0(i,J0){if(U=J0.getViewerPose(X||K),q=J0,U!==null){let R0=U.views;if(G!==null)J.setRenderTargetFramebuffer(_,G.framebuffer),J.setRenderTarget(_);let P0=!1;if(R0.length!==p.cameras.length)p.cameras.length=0,P0=!0;for(let M0=0;M0<R0.length;M0++){let B0=R0[M0],h0=null;if(G!==null)h0=G.getViewport(B0);else{let s0=F.getViewSubImage(E,B0);if(h0=s0.viewport,M0===0)J.setRenderTargetTextures(_,s0.colorTexture,s0.depthStencilTexture),J.setRenderTarget(_)}let y0=S[M0];if(y0===void 0)y0=new SJ,y0.layers.enable(M0),y0.viewport=new XJ,S[M0]=y0;if(y0.matrix.fromArray(B0.transform.matrix),y0.matrix.decompose(y0.position,y0.quaternion,y0.scale),y0.projectionMatrix.fromArray(B0.projectionMatrix),y0.projectionMatrixInverse.copy(y0.projectionMatrix).invert(),y0.viewport.set(h0.x,h0.y,h0.width,h0.height),M0===0)p.matrix.copy(y0.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale);if(P0===!0)p.cameras.push(y0)}let w0=W.enabledFeatures;if(w0&&w0.includes("depth-sensing")&&W.depthUsage=="gpu-optimized"&&k){F=$.getBinding();let M0=F.getDepthInformation(R0[0]);if(M0&&M0.isValid&&M0.texture)z.init(M0,W.renderState)}if(w0&&w0.includes("camera-access")&&k){J.state.unbindTexture(),F=$.getBinding();for(let M0=0;M0<R0.length;M0++){let B0=R0[M0].camera;if(B0){let h0=N[B0];if(!h0)h0=new b7,N[B0]=h0;let y0=F.getCameraImage(B0);h0.sourceTexture=y0}}}}for(let R0=0;R0<B.length;R0++){let P0=A[R0],w0=B[R0];if(P0!==null&&w0!==void 0)w0.update(P0,J0,X||K)}if(a)a(i,J0);if(J0.detectedPlanes)$.dispatchEvent({type:"planesdetected",data:J0});q=null}let L0=new NZ;L0.setAnimationLoop(Q0),this.setAnimationLoop=function(i){a=i},this.dispose=function(){}}}var HG=new KJ,CZ=new f0;CZ.set(-1,0,0,0,1,0,0,0,1);function YG(J,Q){function $(N,D){if(N.matrixAutoUpdate===!0)N.updateMatrix();D.value.copy(N.matrix)}function W(N,D){if(D.color.getRGB(N.fogColor.value,wQ(J)),D.isFog)N.fogNear.value=D.near,N.fogFar.value=D.far;else if(D.isFogExp2)N.fogDensity.value=D.density}function Z(N,D,I,_,B){if(D.isNodeMaterial)D.uniformsNeedUpdate=!1;else if(D.isMeshBasicMaterial)K(N,D);else if(D.isMeshLambertMaterial){if(K(N,D),D.envMap)N.envMapIntensity.value=D.envMapIntensity}else if(D.isMeshToonMaterial)K(N,D),E(N,D);else if(D.isMeshPhongMaterial){if(K(N,D),F(N,D),D.envMap)N.envMapIntensity.value=D.envMapIntensity}else if(D.isMeshStandardMaterial){if(K(N,D),G(N,D),D.isMeshPhysicalMaterial)q(N,D,B)}else if(D.isMeshMatcapMaterial)K(N,D),k(N,D);else if(D.isMeshDepthMaterial)K(N,D);else if(D.isMeshDistanceMaterial)K(N,D),z(N,D);else if(D.isMeshNormalMaterial)K(N,D);else if(D.isLineBasicMaterial){if(H(N,D),D.isLineDashedMaterial)Y(N,D)}else if(D.isPointsMaterial)X(N,D,I,_);else if(D.isSpriteMaterial)U(N,D);else if(D.isShadowMaterial)N.color.value.copy(D.color),N.opacity.value=D.opacity;else if(D.isShaderMaterial)D.uniformsNeedUpdate=!1}function K(N,D){if(N.opacity.value=D.opacity,D.color)N.diffuse.value.copy(D.color);if(D.emissive)N.emissive.value.copy(D.emissive).multiplyScalar(D.emissiveIntensity);if(D.map)N.map.value=D.map,$(D.map,N.mapTransform);if(D.alphaMap)N.alphaMap.value=D.alphaMap,$(D.alphaMap,N.alphaMapTransform);if(D.bumpMap){if(N.bumpMap.value=D.bumpMap,$(D.bumpMap,N.bumpMapTransform),N.bumpScale.value=D.bumpScale,D.side===jJ)N.bumpScale.value*=-1}if(D.normalMap){if(N.normalMap.value=D.normalMap,$(D.normalMap,N.normalMapTransform),N.normalScale.value.copy(D.normalScale),D.side===jJ)N.normalScale.value.negate()}if(D.displacementMap)N.displacementMap.value=D.displacementMap,$(D.displacementMap,N.displacementMapTransform),N.displacementScale.value=D.displacementScale,N.displacementBias.value=D.displacementBias;if(D.emissiveMap)N.emissiveMap.value=D.emissiveMap,$(D.emissiveMap,N.emissiveMapTransform);if(D.specularMap)N.specularMap.value=D.specularMap,$(D.specularMap,N.specularMapTransform);if(D.alphaTest>0)N.alphaTest.value=D.alphaTest;let I=Q.get(D),_=I.envMap,B=I.envMapRotation;if(_){if(N.envMap.value=_,N.envMapRotation.value.setFromMatrix4(HG.makeRotationFromEuler(B)).transpose(),_.isCubeTexture&&_.isRenderTargetTexture===!1)N.envMapRotation.value.premultiply(CZ);N.reflectivity.value=D.reflectivity,N.ior.value=D.ior,N.refractionRatio.value=D.refractionRatio}if(D.lightMap)N.lightMap.value=D.lightMap,N.lightMapIntensity.value=D.lightMapIntensity,$(D.lightMap,N.lightMapTransform);if(D.aoMap)N.aoMap.value=D.aoMap,N.aoMapIntensity.value=D.aoMapIntensity,$(D.aoMap,N.aoMapTransform)}function H(N,D){if(N.diffuse.value.copy(D.color),N.opacity.value=D.opacity,D.map)N.map.value=D.map,$(D.map,N.mapTransform)}function Y(N,D){N.dashSize.value=D.dashSize,N.totalSize.value=D.dashSize+D.gapSize,N.scale.value=D.scale}function X(N,D,I,_){if(N.diffuse.value.copy(D.color),N.opacity.value=D.opacity,N.size.value=D.size*I,N.scale.value=_*0.5,D.map)N.map.value=D.map,$(D.map,N.uvTransform);if(D.alphaMap)N.alphaMap.value=D.alphaMap,$(D.alphaMap,N.alphaMapTransform);if(D.alphaTest>0)N.alphaTest.value=D.alphaTest}function U(N,D){if(N.diffuse.value.copy(D.color),N.opacity.value=D.opacity,N.rotation.value=D.rotation,D.map)N.map.value=D.map,$(D.map,N.mapTransform);if(D.alphaMap)N.alphaMap.value=D.alphaMap,$(D.alphaMap,N.alphaMapTransform);if(D.alphaTest>0)N.alphaTest.value=D.alphaTest}function F(N,D){N.specular.value.copy(D.specular),N.shininess.value=Math.max(D.shininess,0.0001)}function E(N,D){if(D.gradientMap)N.gradientMap.value=D.gradientMap}function G(N,D){if(N.metalness.value=D.metalness,D.metalnessMap)N.metalnessMap.value=D.metalnessMap,$(D.metalnessMap,N.metalnessMapTransform);if(N.roughness.value=D.roughness,D.roughnessMap)N.roughnessMap.value=D.roughnessMap,$(D.roughnessMap,N.roughnessMapTransform);if(D.envMap)N.envMapIntensity.value=D.envMapIntensity}function q(N,D,I){if(N.ior.value=D.ior,D.diffuseRoughness>0){if(N.diffuseRoughness.value=D.diffuseRoughness,D.diffuseRoughnessMap)N.diffuseRoughnessMap.value=D.diffuseRoughnessMap,$(D.diffuseRoughnessMap,N.diffuseRoughnessMapTransform)}if(D.sheen>0){if(N.sheenColor.value.copy(D.sheenColor).multiplyScalar(D.sheen),N.sheenRoughness.value=D.sheenRoughness,D.sheenColorMap)N.sheenColorMap.value=D.sheenColorMap,$(D.sheenColorMap,N.sheenColorMapTransform);if(D.sheenRoughnessMap)N.sheenRoughnessMap.value=D.sheenRoughnessMap,$(D.sheenRoughnessMap,N.sheenRoughnessMapTransform)}if(D.clearcoat>0){if(N.clearcoat.value=D.clearcoat,N.clearcoatRoughness.value=D.clearcoatRoughness,D.clearcoatMap)N.clearcoatMap.value=D.clearcoatMap,$(D.clearcoatMap,N.clearcoatMapTransform);if(D.clearcoatRoughnessMap)N.clearcoatRoughnessMap.value=D.clearcoatRoughnessMap,$(D.clearcoatRoughnessMap,N.clearcoatRoughnessMapTransform);if(D.clearcoatNormalMap){if(N.clearcoatNormalMap.value=D.clearcoatNormalMap,$(D.clearcoatNormalMap,N.clearcoatNormalMapTransform),N.clearcoatNormalScale.value.copy(D.clearcoatNormalScale),D.side===jJ)N.clearcoatNormalScale.value.negate()}}if(D.dispersion>0)N.dispersion.value=D.dispersion;if(D.retroreflectivity>0)N.retroreflectivity.value=D.retroreflectivity;if(D.iridescence>0){if(N.iridescence.value=D.iridescence,N.iridescenceIOR.value=D.iridescenceIOR,N.iridescenceThicknessMinimum.value=D.iridescenceThicknessMinimum,N.iridescenceThicknessMaximum.value=D.iridescenceThicknessMaximum,D.iridescenceMap)N.iridescenceMap.value=D.iridescenceMap,$(D.iridescenceMap,N.iridescenceMapTransform);if(D.iridescenceThicknessMap)N.iridescenceThicknessMap.value=D.iridescenceThicknessMap,$(D.iridescenceThicknessMap,N.iridescenceThicknessMapTransform)}if(D.transmission>0){if(N.transmission.value=D.transmission,N.transmissionSamplerMap.value=I.texture,N.transmissionSamplerSize.value.set(I.width,I.height),D.transmissionMap)N.transmissionMap.value=D.transmissionMap,$(D.transmissionMap,N.transmissionMapTransform);if(N.thickness.value=D.thickness,D.thicknessMap)N.thicknessMap.value=D.thicknessMap,$(D.thicknessMap,N.thicknessMapTransform);N.attenuationDistance.value=D.attenuationDistance,N.attenuationColor.value.copy(D.attenuationColor)}if(D.anisotropy>0){if(N.anisotropyVector.value.set(D.anisotropy*Math.cos(D.anisotropyRotation),D.anisotropy*Math.sin(D.anisotropyRotation)),D.anisotropyMap)N.anisotropyMap.value=D.anisotropyMap,$(D.anisotropyMap,N.anisotropyMapTransform)}if(N.specularIntensity.value=D.specularIntensity,N.specularColor.value.copy(D.specularColor),D.specularColorMap)N.specularColorMap.value=D.specularColorMap,$(D.specularColorMap,N.specularColorMapTransform);if(D.specularIntensityMap)N.specularIntensityMap.value=D.specularIntensityMap,$(D.specularIntensityMap,N.specularIntensityMapTransform)}function k(N,D){if(D.matcap)N.matcap.value=D.matcap}function z(N,D){let I=Q.get(D).light;N.referencePosition.value.setFromMatrixPosition(I.matrixWorld),N.nearDistance.value=I.shadow.camera.near,N.farDistance.value=I.shadow.camera.far}return{refreshFogUniforms:W,refreshMaterialUniforms:Z}}function XG(J,Q,$,W){let Z={},K={};function H(I,_){let B=_.program;W.uniformBlockBinding(I,B,Z[I.id])}function Y(I,_){let B=Z[I.id];if(B===void 0)k(I),B=X(I),Z[I.id]=B,I.addEventListener("dispose",N);let A=_.program;W.updateUBOMapping(I,A);let T=Q.render.frame;if(K[I.id]!==T)U(I),K[I.id]=T}function X(I){let _=J.createBuffer(),B=I.__size,A=I.usage;return J.bindBuffer(J.UNIFORM_BUFFER,_),J.bufferData(J.UNIFORM_BUFFER,B,A),J.bindBuffer(J.UNIFORM_BUFFER,null),_}function U(I){let _=Z[I.id],B=I.uniforms,A=I.__cache;J.bindBuffer(J.UNIFORM_BUFFER,_);for(let T=0,O=B.length;T<O;T++){let L=B[T];if(Array.isArray(L))for(let y=0,m=L.length;y<m;y++)F(L[y],T,y,A);else F(L,T,0,A)}J.bindBuffer(J.UNIFORM_BUFFER,null)}function F(I,_,B,A){if(G(I,_,B,A)===!0){let{__offset:T,value:O}=I;if(Array.isArray(O)){let L=0;for(let y=0;y<O.length;y++){let m=O[y],S=z(m,!0);E(m,I.__data,L),L+=S.storage/Float32Array.BYTES_PER_ELEMENT}}else E(O,I.__data,0);J.bufferSubData(J.UNIFORM_BUFFER,T,I.__data)}}function E(I,_,B){if(typeof I==="number"||typeof I==="boolean")_[B]=I;else if(I.isMatrix3)_[B]=I.elements[0],_[B+1]=I.elements[1],_[B+2]=I.elements[2],_[B+3]=0,_[B+4]=I.elements[3],_[B+5]=I.elements[4],_[B+6]=I.elements[5],_[B+7]=0,_[B+8]=I.elements[6],_[B+9]=I.elements[7],_[B+10]=I.elements[8],_[B+11]=0;else if(ArrayBuffer.isView(I))_.set(I.subarray(0,_.length-B),B);else I.toArray(_,B)}function G(I,_,B,A){let T=I.value,O=_+"_"+B;if(Array.isArray(T)){if(A[O]===void 0)A[O]=[];let L=A[O],y=!1;for(let m=0;m<T.length;m++)if(q(T[m],L,m)===!0)y=!0;return y}return q(T,A,O)}function q(I,_,B){if(_[B]===void 0){if(typeof I==="number"||typeof I==="boolean")_[B]=I;else if(ArrayBuffer.isView(I))_[B]=I.slice();else _[B]=I.clone();return!0}else{let A=_[B];if(typeof I==="number"||typeof I==="boolean"){if(A!==I)return _[B]=I,!0}else if(ArrayBuffer.isView(I))return!0;else if(A.equals(I)===!1)return A.copy(I),!0}return!1}function k(I){let _=I.uniforms,B=0,A=16;for(let O=0,L=_.length;O<L;O++){let y=Array.isArray(_[O])?_[O]:[_[O]];for(let m=0,S=y.length;m<S;m++){let p=y[m],t=Array.isArray(p.value)?p.value:[p.value],P=Array.isArray(_[O])||Array.isArray(p.value),c=B;for(let v=0,Z0=t.length;v<Z0;v++){let u=t[v],a=z(u,P),Q0=B%A,L0=Q0%a.boundary,i=Q0+L0;if(B+=L0,i!==0&&A-i<a.storage)B+=A-i;if(v===0)c=B;B+=a.storage}let o=p.type==="int"?Int32Array:p.type==="uint"?Uint32Array:Float32Array;p.__data=new o((B-c)/Float32Array.BYTES_PER_ELEMENT),p.__offset=c}}let T=B%A;if(T>0)B+=A-T;return I.__size=B,I.__cache={},this}function z(I,_){let B={boundary:0,storage:0};if(typeof I==="number"||typeof I==="boolean")B.boundary=4,B.storage=4;else if(I.isVector2)B.boundary=8,B.storage=8;else if(I.isVector3||I.isColor)B.boundary=16,B.storage=12;else if(I.isVector4)B.boundary=16,B.storage=16;else if(I.isMatrix3)B.boundary=16,B.storage=48;else if(I.isMatrix4)B.boundary=16,B.storage=64;else if(I.isTexture)S0("WebGLRenderer: Texture samplers can not be part of an uniforms group.");else if(ArrayBuffer.isView(I))B.boundary=16,B.storage=I.byteLength;else S0("WebGLRenderer: Unsupported uniform value type.",I);if(_===!0)B.boundary=16,B.storage=Math.ceil(B.storage/16)*16;return B}function N(I){let _=I.target;_.removeEventListener("dispose",N),J.deleteBuffer(Z[_.id]),delete Z[_.id],delete K[_.id]}function D(){for(let I in Z)J.deleteBuffer(Z[I]);Z={},K={}}return{bind:H,update:Y,dispose:D}}var UG=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Q9=null;function GG(){if(Q9===null)Q9=new PQ(UG,16,16,g9,J9),Q9.name="DFG_LUT",Q9.minFilter=pJ,Q9.magFilter=pJ,Q9.wrapS=L7,Q9.wrapT=L7,Q9.generateMipmaps=!1,Q9.needsUpdate=!0;return Q9}class rQ{constructor(J={}){let{canvas:Q=yW(),context:$=null,depth:W=!0,stencil:Z=!1,alpha:K=!1,antialias:H=!1,premultipliedAlpha:Y=!0,preserveDrawingBuffer:X=!1,powerPreference:U="default",failIfMajorPerformanceCaveat:F=!1,reversedDepthBuffer:E=!1,outputBufferType:G=oJ}=J;this.isWebGLRenderer=!0;let q;if($!==null){if(typeof WebGLRenderingContext<"u"&&$ instanceof WebGLRenderingContext)throw Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");q=$.getContextAttributes().alpha}else q=K;let k=G,z=new Set([h6,f6,v6]),N=new Set([oJ,_9,T8,x9,j6,y6]),D=new Uint32Array(4),I=new Int32Array(4),_={textures:[],min:[],max:[],resolution:[]},B=null,A=null,T=[],O=[],L=null;this.domElement=Q,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=eJ,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let y=this,m=!1,S=null,p=null,t=null,P=null;this._outputColorSpace=PW;let c=0,o=0,v=null,Z0=-1,u=null,a=new XJ,Q0=new XJ,L0=null,i=new m0(0),J0=0,R0=Q.width,P0=Q.height,w0=1,k0=null,N0=null,M0=new XJ(0,0,R0,P0),B0=new XJ(0,0,R0,P0),h0=!1,y0=new U8,s0=new y7,n0=!1,UJ=!1,kJ=new KJ,ZJ=new x,YJ=new XJ,FJ={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},TJ=!1;function dJ(){return v===null?w0:1}let j=$;function uJ(M,w){return Q.getContext(M,w)}let t0,DJ,E0,$J,j0,b0,VJ,V,R,f,e,r,K0,X0,l,s,H0,C,n,d,$0,W0,G0;try{let M={alpha:!0,depth:W,stencil:Z,antialias:H,premultipliedAlpha:Y,preserveDrawingBuffer:X,powerPreference:U,failIfMajorPerformanceCaveat:F};if("setAttribute"in Q)Q.setAttribute("data-engine",`three.js r${h$}`);if(Q.addEventListener("webglcontextlost",F0,!1),Q.addEventListener("webglcontextrestored",T0,!1),Q.addEventListener("webglcontextcreationerror",g0,!1),j===null){if(j=uJ("webgl2",M),j===null)if(uJ("webgl2"))throw Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.");else throw Error("THREE.WebGLRenderer: Error creating WebGL context.")}C0()}catch(M){throw Q.removeEventListener("webglcontextlost",F0,!1),Q.removeEventListener("webglcontextrestored",T0,!1),Q.removeEventListener("webglcontextcreationerror",g0,!1),v0("WebGLRenderer: "+M.message),M}function C0(){if(t0=new VX(j),t0.init(),$0=new WG(j,t0),DJ=new GX(j,t0,J,$0),E0=new QG(j,t0),DJ.reversedDepthBuffer&&E)E0.buffers.depth.setReversed(!0);p=j.createFramebuffer(),t=j.createFramebuffer(),P=j.createFramebuffer(),$J=new IX(j),j0=new mU,b0=new $G(j,t0,E0,j0,DJ,$0,$J),VJ=new LX(y),V=new _K(j),W0=new XX(j,V),R=new BX(j,V,$J,W0),f=new _X(j,R,V,W0,$J),C=new AX(j,DJ,b0),l=new NX(j0),e=new pU(y,VJ,t0,DJ,W0,l),r=new YG(y,j0),K0=new dU,X0=new oU(t0),H0=new YX(y,VJ,E0,f,q,Y),s=new JG(y,f,DJ),G0=new XG(j,$J,DJ,E0),n=new UX(j,t0,$J),d=new zX(j,t0,$J),$J.programs=e.programs,y.capabilities=DJ,y.extensions=t0,y.properties=j0,y.renderLists=K0,y.shadowMap=s,y.state=E0,y.info=$J}if(k!==oJ)L=new CX(k,Q.width,Q.height,H,W,Z);let _0=new PZ(y,j);this.xr=_0,this.getContext=function(){return j},this.getContextAttributes=function(){return j.getContextAttributes()},this.forceContextLoss=function(){let M=t0.get("WEBGL_lose_context");if(M)M.loseContext()},this.forceContextRestore=function(){let M=t0.get("WEBGL_lose_context");if(M)M.restoreContext()},this.getPixelRatio=function(){return w0},this.setPixelRatio=function(M){if(M===void 0)return;w0=M,this.setSize(R0,P0,!1)},this.getSize=function(M){return M.set(R0,P0)},this.setSize=function(M,w,g=!0){if(_0.isPresenting){S0("WebGLRenderer: Can't change size while VR device is presenting.");return}if(R0=M,P0=w,Q.width=Math.floor(M*w0),Q.height=Math.floor(w*w0),g===!0)Q.style.width=M+"px",Q.style.height=w+"px";if(L!==null)L.setSize(Q.width,Q.height);this.setViewport(0,0,M,w)},this.getDrawingBufferSize=function(M){return M.set(R0*w0,P0*w0).floor()},this.setDrawingBufferSize=function(M,w,g){R0=M,P0=w,w0=g,Q.width=Math.floor(M*g),Q.height=Math.floor(w*g),this.setViewport(0,0,M,w)},this.setEffects=function(M){if(k===oJ){v0("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(M){for(let w=0;w<M.length;w++)if(M[w].isOutputPass===!0){S0("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}L.setEffects(M||[])},this.getCurrentViewport=function(M){return M.copy(a)},this.getViewport=function(M){return M.copy(M0)},this.setViewport=function(M,w,g,h){if(M.isVector4)M0.set(M.x,M.y,M.z,M.w);else M0.set(M,w,g,h);E0.viewport(a.copy(M0).multiplyScalar(dJ()).round())},this.getScissor=function(M){return M.copy(B0)},this.setScissor=function(M,w,g,h){if(M.isVector4)B0.set(M.x,M.y,M.z,M.w);else B0.set(M,w,g,h);E0.scissor(Q0.copy(B0).multiplyScalar(dJ()).round())},this.getScissorTest=function(){return h0},this.setScissorTest=function(M){E0.setScissorTest(h0=M)},this.setOpaqueSort=function(M){k0=M},this.setTransparentSort=function(M){N0=M},this.getClearColor=function(M){return M.copy(H0.getClearColor())},this.setClearColor=function(){H0.setClearColor(...arguments)},this.getClearAlpha=function(){return H0.getClearAlpha()},this.setClearAlpha=function(){H0.setClearAlpha(...arguments)},this.clear=function(M=!0,w=!0,g=!0){let h=0;if(M){let b=!1;if(v!==null){let U0=v.texture.format;b=z.has(U0)}if(b){let U0=v.texture.type,V0=N.has(U0),Y0=H0.getClearColor(),O0=H0.getClearAlpha(),A0=Y0.r,x0=Y0.g,l0=Y0.b;if(V0)D[0]=A0,D[1]=x0,D[2]=l0,D[3]=O0,j.clearBufferuiv(j.COLOR,0,D);else I[0]=A0,I[1]=x0,I[2]=l0,I[3]=O0,j.clearBufferiv(j.COLOR,0,I)}else h|=j.COLOR_BUFFER_BIT}if(w)h|=j.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0);if(g)h|=j.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295);if(h!==0)j.clear(h)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(M){M.setRenderer(this),S=M},this.dispose=function(){Q.removeEventListener("webglcontextlost",F0,!1),Q.removeEventListener("webglcontextrestored",T0,!1),Q.removeEventListener("webglcontextcreationerror",g0,!1),H0.dispose(),K0.dispose(),X0.dispose(),b0.dispose(),j0.dispose(),VJ.dispose(),f.dispose(),R.dispose(),W0.dispose(),G0.dispose(),e.dispose(),_0.dispose(),_0.removeEventListener("sessionstart",tQ),_0.removeEventListener("sessionend",eQ),T9.stop()};function F0(M){M.preventDefault(),VQ("WebGLRenderer: Context Lost."),m=!0}function T0(){VQ("WebGLRenderer: Context Restored."),m=!1;let M=$J.autoReset,w=s.enabled,g=s.autoUpdate,h=s.needsUpdate,b=s.type;C0(),$J.autoReset=M,s.enabled=w,s.autoUpdate=g,s.needsUpdate=h,s.type=b}function g0(M){v0("WebGLRenderer: A WebGL context could not be created. Reason: ",M.statusMessage)}function D0(M){let w=M.target;w.removeEventListener("dispose",D0),e0(w)}function e0(M){OJ(M),j0.remove(M)}function OJ(M){let w=j0.get(M).programs;if(w!==void 0){if(w.forEach(function(g){e.releaseProgram(g)}),M.isShaderMaterial)e.releaseShaderCache(M)}}this.renderBufferDirect=function(M,w,g,h,b,U0){if(w===null)w=FJ;let V0=b.isMesh&&b.matrixWorld.determinantAffine()<0,Y0=jZ(M,w,g,h,b);E0.setMaterial(h,V0);let O0=g.index,A0=1;if(h.wireframe===!0){if(O0=R.getWireframeAttribute(g),O0===void 0)return;A0=2}let x0=g.drawRange,l0=g.attributes.position,z0=x0.start*A0,d0=(x0.start+x0.count)*A0;if(U0!==null)z0=Math.max(z0,U0.start*A0),d0=Math.min(d0,(U0.start+U0.count)*A0);if(O0!==null)z0=Math.max(z0,0),d0=Math.min(d0,O0.count);else if(l0!==void 0&&l0!==null)z0=Math.max(z0,0),d0=Math.min(d0,l0.count);let GJ=d0-z0;if(GJ<0||GJ===1/0)return;W0.setup(b,h,Y0,g,O0);let WJ,JJ=n;if(O0!==null)WJ=V.get(O0),JJ=d,JJ.setIndex(WJ);if(b.isMesh)if(h.wireframe===!0)E0.setLineWidth(h.wireframeLinewidth*dJ()),JJ.setMode(j.LINES);else JJ.setMode(j.TRIANGLES);else if(b.isLine){let BJ=h.linewidth;if(BJ===void 0)BJ=1;if(E0.setLineWidth(BJ*dJ()),b.isLineSegments)JJ.setMode(j.LINES);else if(b.isLineLoop)JJ.setMode(j.LINE_LOOP);else JJ.setMode(j.LINE_STRIP)}else if(b.isPoints)JJ.setMode(j.POINTS);else if(b.isSprite)JJ.setMode(j.TRIANGLES);if(b.isBatchedMesh)if(!t0.get("WEBGL_multi_draw")){let{_multiDrawStarts:BJ,_multiDrawCounts:I0,_multiDrawCount:wJ}=b,o0=O0?V.get(O0).bytesPerElement:1,S9=j0.get(h).currentProgram.getUniforms();for(let zJ=0;zJ<wJ;zJ++)S9.setValue(j,"_gl_DrawID",zJ),JJ.render(BJ[zJ]/o0,I0[zJ])}else JJ.renderMultiDraw(b._multiDrawStarts,b._multiDrawCounts,b._multiDrawCount);else if(b.isInstancedMesh)JJ.renderInstances(z0,GJ,b.count);else if(g.isInstancedBufferGeometry){let BJ=g._maxInstanceCount!==void 0?g._maxInstanceCount:1/0,I0=Math.min(g.instanceCount,BJ);JJ.renderInstances(z0,GJ,I0)}else JJ.render(z0,GJ)};function W9(M,w,g,h){if(S!==null&&M.isNodeMaterial)S.setObject(h,M);if(n0===!0)l.setState(M,g,!1);if(M.transparent===!0&&M.side===tJ&&M.forceSinglePass===!1)M.side=jJ,M.needsUpdate=!0,M8(M,w,h),M.side=N8,M.needsUpdate=!0,M8(M,w,h),M.side=tJ;else M8(M,w,h)}this.compile=function(M,w,g=null){if(g===null)g=M;if(S!==null)S.renderStart(M,w,g);if(A=X0.get(g),A.init(w),O.push(A),g.traverseVisible(function(b){if(b.isLight&&b.layers.test(w.layers)){if(A.pushLight(b),b.castShadow)A.pushShadow(b)}}),M!==g)M.traverseVisible(function(b){if(b.isLight&&b.layers.test(w.layers)){if(A.pushLight(b),b.castShadow)A.pushShadow(b)}});if(A.setupLights(),S!==null)S.updateLights(A.state.lightsArray);if(UJ=this.localClippingEnabled,n0=l.init(this.clippingPlanes,UJ),n0===!0)l.setGlobalState(this.clippingPlanes,w);if(S!==null)s.render(A.state.shadowsArray,g,w);let h=new Set;if(M.traverse(function(b){if(!(b.isMesh||b.isPoints||b.isLine||b.isSprite))return;let U0=b.material;if(U0)if(Array.isArray(U0))for(let V0=0;V0<U0.length;V0++){let Y0=U0[V0];W9(Y0,g,w,b),h.add(Y0)}else W9(U0,g,w,b),h.add(U0)}),A=O.pop(),S!==null)S.renderEnd();return h},this.compileAsync=function(M,w,g=null){let h=this.compile(M,w,g);return new Promise((b)=>{function U0(){if(h.forEach(function(V0){let O0=j0.get(V0).currentProgram;if(O0===void 0||O0.isReady())h.delete(V0)}),h.size===0){b(M);return}setTimeout(U0,10)}if(t0.get("KHR_parallel_shader_compile")!==null)U0();else setTimeout(U0,10)})};let s7=null;function TZ(M){if(s7)s7(M)}function tQ(){T9.stop()}function eQ(){T9.start()}let T9=new NZ;if(T9.setAnimationLoop(TZ),typeof self<"u")T9.setContext(self);this.setAnimationLoop=function(M){s7=M,_0.setAnimationLoop(M),M===null?T9.stop():T9.start()},_0.addEventListener("sessionstart",tQ),_0.addEventListener("sessionend",eQ),this.render=function(M,w){if(w!==void 0&&w.isCamera!==!0){v0("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(m===!0)return;if(S!==null)S.renderStart(M,w);let g=_0.enabled===!0&&_0.isPresenting===!0,h=L!==null&&(v===null||g)&&L.begin(y,v);if(M.matrixWorldAutoUpdate===!0)M.updateMatrixWorld();if(w.parent===null&&w.matrixWorldAutoUpdate===!0)w.updateMatrixWorld();if(_0.enabled===!0&&_0.isPresenting===!0&&(L===null||L.isCompositing()===!1)){if(_0.cameraAutoUpdate===!0)_0.updateCamera(w);w=_0.getCamera()}if(M.isScene===!0)M.onBeforeRender(y,M,w,v);if(A=X0.get(M,O.length),A.init(w),A.state.textureUnits=b0.getTextureUnits(),O.push(A),kJ.multiplyMatrices(w.projectionMatrix,w.matrixWorldInverse),w.isArrayCamera)s0.setFromArrayCamera(w);else y0.setFromProjectionMatrix(kJ,LQ,w.reversedDepth);if(UJ=this.localClippingEnabled,n0=l.init(this.clippingPlanes,UJ),B=K0.get(M,T.length),B.init(),T.push(B),this.info.render.frame++,_0.enabled===!0&&_0.isPresenting===!0){let V0=y.xr.getDepthSensingMesh();if(V0!==null)i7(V0,w,-1/0,y.sortObjects)}if(i7(M,w,0,y.sortObjects),B.finish(),S!==null)S.updateLights(A.state.lightsArray);if(y.sortObjects===!0)B.sort(k0,N0);if(TJ=_0.enabled===!1||_0.isPresenting===!1||_0.hasDepthSensing()===!1,TJ)H0.addToRenderList(B,M);if(this.info.autoReset===!0)this.info.reset();if(n0===!0)l.beginShadows();let b=A.state.shadowsArray;if(s.render(b,M,w),n0===!0)l.endShadows();if((h&&L.hasRenderPass())===!1){let{opaque:V0,transmissive:Y0}=B;if(A.setupLights(),w.isArrayCamera){let O0=w.cameras;if(Y0.length>0)for(let A0=0,x0=O0.length;A0<x0;A0++){let l0=O0[A0];Q$(V0,Y0,M,l0)}if(TJ)H0.render(M);for(let A0=0,x0=O0.length;A0<x0;A0++){let l0=O0[A0];J$(B,M,l0,l0.viewport)}}else{if(Y0.length>0)Q$(V0,Y0,M,w);if(TJ)H0.render(M);J$(B,M,w)}}if(v!==null&&o===0)b0.updateMultisampleRenderTarget(v),b0.updateRenderTargetMipmap(v);if(h)L.end(y);if(M.isScene===!0)M.onAfterRender(y,M,w);if(W0.resetDefaultState(),Z0=-1,u=null,O.pop(),O.length>0){if(A=O[O.length-1],b0.setTextureUnits(A.state.textureUnits),n0===!0)l.setGlobalState(y.clippingPlanes,A.state.camera)}else A=null;if(T.pop(),T.length>0)B=T[T.length-1];else B=null;if(S!==null)S.renderEnd()};function i7(M,w,g,h){if(M.visible===!1)return;if(M.layers.test(w.layers)){if(M.isGroup)g=M.renderOrder;else if(M.isLOD){if(M.autoUpdate===!0)M.update(w)}else if(M.isLight){if(A.pushLight(M),M.castShadow)A.pushShadow(M)}else if(M.isSprite){let V0=w.isArrayCamera?s0:y0;if(!M.frustumCulled||M.intersectsFrustum(V0)){if(h)YJ.setFromMatrixPosition(M.matrixWorld).applyMatrix4(kJ);let Y0=f.update(M),O0=M.material;if(O0.visible)B.push(M,Y0,O0,g,YJ.z,null,w)}}else if(M.isMesh||M.isLine||M.isPoints){let V0=w.isArrayCamera?s0:y0;if(!M.frustumCulled||M.intersectsFrustum(V0)){let Y0=f.update(M),O0=M.material;if(h){if(M.boundingSphere!==void 0){if(M.boundingSphere===null)M.computeBoundingSphere();YJ.copy(M.boundingSphere.center)}else{if(Y0.boundingSphere===null)Y0.computeBoundingSphere();YJ.copy(Y0.boundingSphere.center)}YJ.applyMatrix4(M.matrixWorld).applyMatrix4(kJ)}if(Array.isArray(O0)){let A0=Y0.groups;for(let x0=0,l0=A0.length;x0<l0;x0++){let z0=A0[x0],d0=O0[z0.materialIndex];if(d0&&d0.visible)B.push(M,Y0,d0,g,YJ.z,z0,w)}}else if(O0.visible)B.push(M,Y0,O0,g,YJ.z,null,w)}}}let U0=M.children;for(let V0=0,Y0=U0.length;V0<Y0;V0++)i7(U0[V0],w,g,h)}function J$(M,w,g,h){let{opaque:b,transmissive:U0,transparent:V0}=M;if(A.setupLightsView(g),n0===!0)l.setGlobalState(y.clippingPlanes,g);if(h)E0.viewport(a.copy(h));if(b.length>0)d8(b,w,g);if(U0.length>0)d8(U0,w,g);if(V0.length>0)d8(V0,w,g);E0.buffers.depth.setTest(!0),E0.buffers.depth.setMask(!0),E0.buffers.color.setMask(!0),E0.setPolygonOffset(!1)}function Q$(M,w,g,h){if((g.isScene===!0?g.overrideMaterial:null)!==null)return;if(A.state.transmissionRenderTarget[h.id]===void 0){let z0=t0.has("EXT_color_buffer_half_float")||t0.has("EXT_color_buffer_float");A.state.transmissionRenderTarget[h.id]=new mJ(1,1,{generateMipmaps:!0,type:z0?J9:oJ,minFilter:A9,samples:Math.max(4,DJ.samples),stencilBuffer:Z,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:u0.workingColorSpace})}let U0=A.state.transmissionRenderTarget[h.id],V0=h.viewport||a;U0.setSize(V0.z*y.transmissionResolutionScale,V0.w*y.transmissionResolutionScale);let Y0=y.getRenderTarget(),O0=y.getActiveCubeFace(),A0=y.getActiveMipmapLevel();if(y.setRenderTarget(U0),y.getClearColor(i),J0=y.getClearAlpha(),J0<1)y.setClearColor(16777215,0.5);if(y.clear(),TJ)H0.render(g);let x0=y.toneMapping;y.toneMapping=eJ;let l0=h.viewport;if(h.viewport!==void 0)h.viewport=void 0;if(A.setupLightsView(h),n0===!0)l.setGlobalState(y.clippingPlanes,h);if(d8(M,g,h),b0.updateMultisampleRenderTarget(U0),b0.updateRenderTargetMipmap(U0),t0.has("WEBGL_multisampled_render_to_texture")===!1){let z0=!1;for(let d0=0,GJ=w.length;d0<GJ;d0++){let WJ=w[d0],{object:JJ,geometry:BJ,material:I0,group:wJ}=WJ;if(I0.side===tJ&&JJ.layers.test(h.layers)){let o0=I0.side;I0.side=jJ,I0.needsUpdate=!0,$$(JJ,g,h,BJ,I0,wJ),I0.side=o0,I0.needsUpdate=!0,z0=!0}}if(z0===!0)b0.updateMultisampleRenderTarget(U0),b0.updateRenderTargetMipmap(U0)}if(y.setRenderTarget(Y0,O0,A0),y.setClearColor(i,J0),l0!==void 0)h.viewport=l0;y.toneMapping=x0}function d8(M,w,g){let h=w.isScene===!0?w.overrideMaterial:null;for(let b=0,U0=M.length;b<U0;b++){let V0=M[b],{object:Y0,geometry:O0,group:A0}=V0,x0=V0.material;if(x0.allowOverride===!0&&h!==null)x0=h;if(Y0.layers.test(g.layers))$$(Y0,w,g,O0,x0,A0)}}function $$(M,w,g,h,b,U0){if(S!==null&&b.isNodeMaterial)S.setObject(M,b);if(M.onBeforeRender(y,w,g,h,b,U0),M.modelViewMatrix.multiplyMatrices(g.matrixWorldInverse,M.matrixWorld),M.normalMatrix.getNormalMatrix(M.modelViewMatrix),b.onBeforeRender(y,w,g,h,M,U0),b.transparent===!0&&b.side===tJ&&b.forceSinglePass===!1)b.side=jJ,b.needsUpdate=!0,y.renderBufferDirect(g,w,h,b,M,U0),b.side=N8,b.needsUpdate=!0,y.renderBufferDirect(g,w,h,b,M,U0),b.side=tJ;else y.renderBufferDirect(g,w,h,b,M,U0);M.onAfterRender(y,w,g,h,b,U0)}function W$(M){let w=0;for(let g of M)if(g.texture!==null)w++;return w}function M8(M,w,g){if(w.isScene!==!0)w=FJ;let h=j0.get(M),b=A.state.lights,U0=A.state.shadowsArray,V0=b.state.version,Y0=e.getParameters(M,b.state,U0,w,g,A.state.lightProbeGridArray),O0=e.getProgramCacheKey(Y0),A0=h.programs;h.environment=M.isMeshStandardMaterial||M.isMeshLambertMaterial||M.isMeshPhongMaterial?w.environment:null,h.fog=w.fog;let x0=M.isMeshStandardMaterial||M.isMeshLambertMaterial&&!M.envMap||M.isMeshPhongMaterial&&!M.envMap;if(h.envMap=VJ.get(M.envMap||h.environment,x0),h.envMapRotation=h.environment!==null&&M.envMap===null?w.environmentRotation:M.envMapRotation,A0===void 0)M.addEventListener("dispose",D0),A0=new Map,h.programs=A0,h.programVariants=new Map;let l0=A0.get(O0);if(l0!==void 0){if(h.currentProgram===l0&&h.lightsStateVersion===V0)return K$(M,Y0),l0}else{if(Y0.uniforms=e.getUniforms(M),S!==null&&M.isNodeMaterial)S.build(M,g,Y0);M.onBeforeCompile(Y0,y),l0=e.acquireProgram(Y0,O0),A0.set(O0,l0),h.uniforms=Y0.uniforms}let z0=h.uniforms;if(!M.isShaderMaterial&&!M.isRawShaderMaterial||M.clipping===!0)z0.clippingPlanes=l.uniform;if(K$(M,Y0),h.needsLights=vZ(M),h.lightsStateVersion=V0,h.needsLights)z0.ambientLightColor.value=b.state.ambient,z0.lightProbe.value=b.state.probe,z0.sunLights.value=b.state.sun,z0.sunLightShadows.value=b.state.sunShadow,z0.directionalLights.value=b.state.directional,z0.directionalLightShadows.value=b.state.directionalShadow,z0.spotLights.value=b.state.spot,z0.spotLightShadows.value=b.state.spotShadow,z0.rectAreaLights.value=b.state.rectArea,z0.ltc_1.value=b.state.rectAreaLTC1,z0.ltc_2.value=b.state.rectAreaLTC2,z0.pointLights.value=b.state.point,z0.pointLightShadows.value=b.state.pointShadow,z0.hemisphereLights.value=b.state.hemi,z0.sunShadowMatrix.value=b.state.sunShadowMatrix,z0.sunShadowCascade.value=b.state.sunShadowCascade,z0.directionalShadowMatrix.value=b.state.directionalShadowMatrix,z0.spotLightMatrix.value=b.state.spotLightMatrix,z0.spotLightMap.value=b.state.spotLightMap,z0.pointShadowMatrix.value=b.state.pointShadowMatrix;return h.numLightProbeGrids=W$(A.state.lightProbeGridArray),h.currentProgram=l0,h.uniformsList=null,l0}function SZ(M,w,g,h,b){let U0=j0.get(M),V0=U0.currentProgram.id+","+h+","+b,Y0=U0.programVariants.get(V0);if(Y0===void 0)Y0=M8(M,w,g),U0.programVariants.set(V0,Y0);else U0.currentProgram=Y0,U0.uniformsList=null,U0.outputColorSpace=h,U0.toneMapping=b;return Y0}function Z$(M){if(M.uniformsList===null){let w=M.currentProgram.getUniforms();M.uniformsList=m8.seqWithValue(w.seq,M.uniforms)}return M.uniformsList}function K$(M,w){let g=j0.get(M);g.outputColorSpace=w.outputColorSpace,g.batching=w.batching,g.batchingColor=w.batchingColor,g.instancing=w.instancing,g.instancingColor=w.instancingColor,g.instancingMorph=w.instancingMorph,g.skinning=w.skinning,g.morphTargets=w.morphTargets,g.morphNormals=w.morphNormals,g.morphColors=w.morphColors,g.morphTargetsCount=w.morphTargetsCount,g.numClippingPlanes=w.numClippingPlanes,g.numIntersection=w.numClipIntersection,g.vertexAlphas=w.vertexAlphas,g.vertexTangents=w.vertexTangents,g.toneMapping=w.toneMapping}function jZ(M,w,g,h,b){if(w.isScene!==!0)w=FJ;b0.resetTextureUnits();let U0=w.fog,V0=h.isMeshStandardMaterial||h.isMeshLambertMaterial||h.isMeshPhongMaterial?w.environment:null,Y0=v===null?y.outputColorSpace:v.isXRRenderTarget===!0?v.texture.colorSpace:u0.workingColorSpace,O0=h.isMeshStandardMaterial||h.isMeshLambertMaterial&&!h.envMap||h.isMeshPhongMaterial&&!h.envMap,A0=VJ.get(h.envMap||V0,O0),x0=h.vertexColors===!0&&!!g.attributes.color&&g.attributes.color.itemSize===4,l0=!!g.attributes.tangent&&(!!h.normalMap||h.anisotropy>0),z0=!!g.morphAttributes.position,d0=!!g.morphAttributes.normal,GJ=!!g.morphAttributes.color,WJ=eJ;if(h.toneMapped){if(v===null||v.isXRRenderTarget===!0)WJ=y.toneMapping}let JJ=g.morphAttributes.position||g.morphAttributes.normal||g.morphAttributes.color,BJ=JJ!==void 0?JJ.length:0,I0=j0.get(h),wJ=A.state.lights;if(n0===!0){if(UJ===!0||M!==u){let HJ=M===u&&h.id===Z0;l.setState(h,M,HJ)}}let o0=!1,S9=!1;if(h.version===I0.__version){if(I0.needsLights&&I0.lightsStateVersion!==wJ.state.version)o0=!0;else if(b.isBatchedMesh&&I0.batching===!1)o0=!0;else if(!b.isBatchedMesh&&I0.batching===!0)o0=!0;else if(b.isBatchedMesh&&I0.batchingColor===!0&&b._colorsTexture===null)o0=!0;else if(b.isBatchedMesh&&I0.batchingColor===!1&&b._colorsTexture!==null)o0=!0;else if(b.isInstancedMesh&&I0.instancing===!1)o0=!0;else if(!b.isInstancedMesh&&I0.instancing===!0)o0=!0;else if(b.isSkinnedMesh&&I0.skinning===!1)o0=!0;else if(!b.isSkinnedMesh&&I0.skinning===!0)o0=!0;else if(b.isInstancedMesh&&I0.instancingColor===!0&&b.instanceColor===null)o0=!0;else if(b.isInstancedMesh&&I0.instancingColor===!1&&b.instanceColor!==null)o0=!0;else if(b.isInstancedMesh&&I0.instancingMorph===!0&&b.morphTexture===null)o0=!0;else if(b.isInstancedMesh&&I0.instancingMorph===!1&&b.morphTexture!==null)o0=!0;else if(I0.envMap!==A0)o0=!0;else if(h.fog===!0&&I0.fog!==U0)o0=!0;else if(I0.numClippingPlanes!==void 0&&(I0.numClippingPlanes!==l.numPlanes||I0.numIntersection!==l.numIntersection))o0=!0;else if(I0.vertexAlphas!==x0)o0=!0;else if(I0.vertexTangents!==l0)o0=!0;else if(I0.morphTargets!==z0)o0=!0;else if(I0.morphNormals!==d0)o0=!0;else if(I0.morphColors!==GJ)o0=!0;else if(I0.morphTargetsCount!==BJ)o0=!0;else if(I0.numLightProbeGrids!==W$(A.state.lightProbeGridArray))o0=!0;else if(I0.outputColorSpace!==Y0||I0.toneMapping!==WJ)S9=!0}else o0=!0,I0.__version=h.version;let zJ=I0.currentProgram;if(o0===!0||S9===!0){if(zJ=S9===!0?SZ(h,w,b,Y0,WJ):M8(h,w,b),S&&h.isNodeMaterial)S.onUpdateProgram(h,zJ,I0)}let u8=!1,R9=!1,j9=!1,i0=zJ.getUniforms(),LJ=I0.uniforms;if(E0.useProgram(zJ.program))u8=!0,R9=!0,j9=!0;if(h.id!==Z0)Z0=h.id,R9=!0;if(u8||u!==M){if(E0.buffers.depth.getReversed()&&M.reversedDepth!==!0)M._reversedDepth=!0,M.updateProjectionMatrix();i0.setValue(j,"projectionMatrix",M.projectionMatrix),i0.setValue(j,"viewMatrix",M.matrixWorldInverse);let RJ=i0.map.cameraPosition;if(RJ!==void 0)RJ.setValue(j,ZJ.setFromMatrixPosition(M.matrixWorld));if(DJ.logarithmicDepthBuffer)i0.setValue(j,"logDepthBufFC",2/(Math.log(M.far+1)/Math.LN2));if(h.isMeshPhongMaterial||h.isMeshToonMaterial||h.isMeshLambertMaterial||h.isMeshBasicMaterial||h.isMeshStandardMaterial||h.isShaderMaterial)i0.setValue(j,"isOrthographic",M.isOrthographicCamera===!0);if(u!==M)u=M,R9=!0,j9=!0}if(I0.needsLights){if(wJ.state.sunShadowMap.length>0)i0.setValue(j,"sunShadowMap",wJ.state.sunShadowMap,b0);if(wJ.state.directionalShadowMap.length>0)i0.setValue(j,"directionalShadowMap",wJ.state.directionalShadowMap,b0);if(wJ.state.spotShadowMap.length>0)i0.setValue(j,"spotShadowMap",wJ.state.spotShadowMap,b0);if(wJ.state.pointShadowMap.length>0)i0.setValue(j,"pointShadowMap",wJ.state.pointShadowMap,b0)}if(b.isSkinnedMesh){i0.setOptional(j,b,"bindMatrix"),i0.setOptional(j,b,"bindMatrixInverse");let HJ=b.skeleton;if(HJ){if(HJ.boneTexture===null)HJ.computeBoneTexture();i0.setValue(j,"boneTexture",HJ.boneTexture,b0)}}if(b.isBatchedMesh){if(i0.setOptional(j,b,"batchingTexture"),i0.setValue(j,"batchingTexture",b._matricesTexture,b0),i0.setOptional(j,b,"batchingIdTexture"),i0.setValue(j,"batchingIdTexture",b._indirectTexture,b0),i0.setOptional(j,b,"batchingColorTexture"),b._colorsTexture!==null)i0.setValue(j,"batchingColorTexture",b._colorsTexture,b0)}let cJ=g.morphAttributes;if(cJ.position!==void 0||cJ.normal!==void 0||cJ.color!==void 0)C.update(b,g,zJ);if(R9||I0.receiveShadow!==b.receiveShadow)I0.receiveShadow=b.receiveShadow,i0.setValue(j,"receiveShadow",b.receiveShadow);if((h.isMeshStandardMaterial||h.isMeshLambertMaterial||h.isMeshPhongMaterial)&&h.envMap===null&&w.environment!==null)LJ.envMapIntensity.value=w.environmentIntensity;if(LJ.dfgLUT!==void 0)LJ.dfgLUT.value=GG();if(R9){if(i0.setValue(j,"toneMappingExposure",y.toneMappingExposure),I0.needsLights)yZ(LJ,j9);if(U0&&h.fog===!0)r.refreshFogUniforms(LJ,U0);if(r.refreshMaterialUniforms(LJ,h,w0,P0,A.state.transmissionRenderTarget[M.id]),I0.needsLights&&I0.numLightProbeGrids>0){let HJ=_,RJ=0;for(let Z9 of A.state.lightProbeGridArray){if(Z9.texture===null)continue;HJ.textures[RJ]=Z9.texture,HJ.min[RJ]=Z9.boundingBox.min,HJ.max[RJ]=Z9.boundingBox.max,HJ.resolution[RJ]=Z9.resolution,RJ++}for(let Z9 in HJ)HJ[Z9].length=RJ;LJ.probesSH.value=HJ.textures,LJ.probesMin.value=HJ.min,LJ.probesMax.value=HJ.max,LJ.probesResolution.value=HJ.resolution}m8.upload(j,Z$(I0),LJ,b0)}if(h.isShaderMaterial&&h.uniformsNeedUpdate===!0)m8.upload(j,Z$(I0),LJ,b0),h.uniformsNeedUpdate=!1;if(h.isSpriteMaterial)i0.setValue(j,"center",b.center);if(i0.setValue(j,"modelViewMatrix",b.modelViewMatrix),i0.setValue(j,"normalMatrix",b.normalMatrix),i0.setValue(j,"modelMatrix",b.matrixWorld),h.uniformsGroups!==void 0){let HJ=h.uniformsGroups;for(let RJ=0,Z9=HJ.length;RJ<Z9;RJ++){let Y$=HJ[RJ];G0.update(Y$,zJ),G0.bind(Y$,zJ)}}return zJ}function yZ(M,w){M.ambientLightColor.needsUpdate=w,M.lightProbe.needsUpdate=w,M.sunLights.needsUpdate=w,M.sunLightShadows.needsUpdate=w,M.directionalLights.needsUpdate=w,M.directionalLightShadows.needsUpdate=w,M.pointLights.needsUpdate=w,M.pointLightShadows.needsUpdate=w,M.spotLights.needsUpdate=w,M.spotLightShadows.needsUpdate=w,M.rectAreaLights.needsUpdate=w,M.hemisphereLights.needsUpdate=w}function vZ(M){return M.isMeshLambertMaterial||M.isMeshToonMaterial||M.isMeshPhongMaterial||M.isMeshStandardMaterial||M.isShadowMaterial||M.isShaderMaterial&&M.lights===!0}this.getActiveCubeFace=function(){return c},this.getActiveMipmapLevel=function(){return o},this.getRenderTarget=function(){return v},this.setRenderTargetTextures=function(M,w,g){let h=j0.get(M);if(h.__autoAllocateDepthBuffer=M.resolveDepthBuffer===!1,h.__autoAllocateDepthBuffer===!1)h.__useRenderToTexture=!1;j0.get(M.texture).__webglTexture=w,j0.get(M.depthTexture).__webglTexture=h.__autoAllocateDepthBuffer?void 0:g,h.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(M,w){let g=j0.get(M);g.__webglFramebuffer=w,g.__useDefaultFramebuffer=w===void 0},this.setRenderTarget=function(M,w=0,g=0){v=M,c=w,o=g;let h=null,b=!1,U0=!1;if(M){let Y0=j0.get(M);if(Y0.__useDefaultFramebuffer!==void 0){E0.bindFramebuffer(j.FRAMEBUFFER,Y0.__webglFramebuffer),a.copy(M.viewport),Q0.copy(M.scissor),L0=M.scissorTest,E0.viewport(a),E0.scissor(Q0),E0.setScissorTest(L0),Z0=-1;return}else if(Y0.__webglFramebuffer===void 0)b0.setupRenderTarget(M);else if(Y0.__hasExternalTextures)b0.rebindTextures(M,j0.get(M.texture).__webglTexture,j0.get(M.depthTexture).__webglTexture);else if(M.depthBuffer){let x0=M.depthTexture;if(Y0.__boundDepthTexture!==x0){if(x0!==null&&j0.has(x0)&&(M.width!==x0.image.width||M.height!==x0.image.height))throw Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");b0.setupDepthRenderbuffer(M)}}let O0=M.texture;if(O0.isData3DTexture||O0.isDataArrayTexture||O0.isCompressedArrayTexture)U0=!0;let A0=j0.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget){if(Array.isArray(A0[w]))h=A0[w][g];else h=A0[w];b=!0}else if(M.samples>0&&b0.useMultisampledRTT(M)===!1)h=j0.get(M).__webglMultisampledFramebuffer;else if(Array.isArray(A0))h=A0[g];else h=A0;a.copy(M.viewport),Q0.copy(M.scissor),L0=M.scissorTest}else a.copy(M0).multiplyScalar(w0).floor(),Q0.copy(B0).multiplyScalar(w0).floor(),L0=h0;if(g!==0)h=p;if(E0.bindFramebuffer(j.FRAMEBUFFER,h))E0.drawBuffers(M,h);if(E0.viewport(a),E0.scissor(Q0),E0.setScissorTest(L0),b){let Y0=j0.get(M.texture);j.framebufferTexture2D(j.FRAMEBUFFER,j.COLOR_ATTACHMENT0,j.TEXTURE_CUBE_MAP_POSITIVE_X+w,Y0.__webglTexture,g)}else if(U0){let Y0=w;for(let O0=0;O0<M.textures.length;O0++){let A0=j0.get(M.textures[O0]);j.framebufferTextureLayer(j.FRAMEBUFFER,j.COLOR_ATTACHMENT0+O0,A0.__webglTexture,g,Y0)}}else if(M!==null&&g!==0){let Y0=j0.get(M.texture);j.framebufferTexture2D(j.FRAMEBUFFER,j.COLOR_ATTACHMENT0,j.TEXTURE_2D,Y0.__webglTexture,g)}Z0=-1};function H$(M){let w=j0.get(M);if(w.__readFormat!==M.format||w.__readType!==M.type)w.__readFormat=M.format,w.__readType=M.type,w.__formatReadable=DJ.textureFormatReadable(M.format),w.__typeReadable=DJ.textureTypeReadable(M.type);return w}if(this.readRenderTargetPixels=function(M,w,g,h,b,U0,V0,Y0=0){if(!(M&&M.isWebGLRenderTarget)){v0("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let O0=j0.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&V0!==void 0){if(O0=O0[V0],Array.isArray(O0))O0=O0[0]}if(O0){E0.bindFramebuffer(j.FRAMEBUFFER,O0);try{let A0=M.textures[Y0],x0=A0.format,l0=A0.type;if(M.textures.length>1)j.readBuffer(j.COLOR_ATTACHMENT0+Y0);let z0=H$(A0);if(z0.__formatReadable===!1){v0("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(z0.__typeReadable===!1){v0("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}if(w>=0&&w<=M.width-h&&(g>=0&&g<=M.height-b))j.readPixels(w,g,h,b,$0.convert(x0),$0.convert(l0),U0)}finally{let A0=v!==null?j0.get(v).__webglFramebuffer:null;E0.bindFramebuffer(j.FRAMEBUFFER,A0)}}},this.readRenderTargetPixelsAsync=async function(M,w,g,h,b,U0,V0,Y0=0){if(!(M&&M.isWebGLRenderTarget))throw Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let O0=j0.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&V0!==void 0){if(O0=O0[V0],Array.isArray(O0))O0=O0[0]}if(O0)if(w>=0&&w<=M.width-h&&(g>=0&&g<=M.height-b)){E0.bindFramebuffer(j.FRAMEBUFFER,O0);let A0=M.textures[Y0],x0=A0.format,l0=A0.type;if(M.textures.length>1)j.readBuffer(j.COLOR_ATTACHMENT0+Y0);let z0=H$(A0);if(z0.__formatReadable===!1)throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(z0.__typeReadable===!1)throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let d0=j.createBuffer();j.bindBuffer(j.PIXEL_PACK_BUFFER,d0),j.bufferData(j.PIXEL_PACK_BUFFER,U0.byteLength,j.STREAM_READ),j.readPixels(w,g,h,b,$0.convert(x0),$0.convert(l0),0),j.bindBuffer(j.PIXEL_PACK_BUFFER,null);let GJ=v!==null?j0.get(v).__webglFramebuffer:null;E0.bindFramebuffer(j.FRAMEBUFFER,GJ);let WJ=j.fenceSync(j.SYNC_GPU_COMMANDS_COMPLETE,0);return j.flush(),await fW(j,WJ,4),j.bindBuffer(j.PIXEL_PACK_BUFFER,d0),j.getBufferSubData(j.PIXEL_PACK_BUFFER,0,U0),j.bindBuffer(j.PIXEL_PACK_BUFFER,null),j.deleteBuffer(d0),j.deleteSync(WJ),U0}else throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(M,w=null,g=0){let h=Math.pow(2,-g),b=Math.floor(M.image.width*h),U0=Math.floor(M.image.height*h),V0=w!==null?w.x:0,Y0=w!==null?w.y:0;b0.setTexture2D(M,0),j.copyTexSubImage2D(j.TEXTURE_2D,g,0,0,V0,Y0,b,U0),E0.unbindTexture()},this.copyTextureToTexture=function(M,w,g=null,h=null,b=0,U0=0){let V0,Y0,O0,A0,x0,l0,z0,d0,GJ,WJ=M.isCompressedTexture?M.mipmaps[U0]:M.image;if(g!==null)V0=g.max.x-g.min.x,Y0=g.max.y-g.min.y,O0=g.isBox3?g.max.z-g.min.z:1,A0=g.min.x,x0=g.min.y,l0=g.isBox3?g.min.z:0;else{let i0=Math.pow(2,-b);if(V0=Math.floor(WJ.width*i0),Y0=Math.floor(WJ.height*i0),M.isDataArrayTexture)O0=WJ.depth;else if(M.isData3DTexture)O0=Math.floor(WJ.depth*i0);else O0=1;A0=0,x0=0,l0=0}if(h!==null)z0=h.x,d0=h.y,GJ=h.z;else z0=0,d0=0,GJ=0;let JJ=$0.convert(w.format),BJ=$0.convert(w.type),I0;if(w.isData3DTexture)b0.setTexture3D(w,0),I0=j.TEXTURE_3D;else if(w.isDataArrayTexture||w.isCompressedArrayTexture)b0.setTexture2DArray(w,0),I0=j.TEXTURE_2D_ARRAY;else b0.setTexture2D(w,0),I0=j.TEXTURE_2D;E0.activeTexture(j.TEXTURE0),E0.pixelStorei(j.UNPACK_FLIP_Y_WEBGL,w.flipY),E0.pixelStorei(j.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),E0.pixelStorei(j.UNPACK_ALIGNMENT,w.unpackAlignment);let wJ=E0.getParameter(j.UNPACK_ROW_LENGTH),o0=E0.getParameter(j.UNPACK_IMAGE_HEIGHT),S9=E0.getParameter(j.UNPACK_SKIP_PIXELS),zJ=E0.getParameter(j.UNPACK_SKIP_ROWS),u8=E0.getParameter(j.UNPACK_SKIP_IMAGES);E0.pixelStorei(j.UNPACK_ROW_LENGTH,WJ.width),E0.pixelStorei(j.UNPACK_IMAGE_HEIGHT,WJ.height),E0.pixelStorei(j.UNPACK_SKIP_PIXELS,A0),E0.pixelStorei(j.UNPACK_SKIP_ROWS,x0),E0.pixelStorei(j.UNPACK_SKIP_IMAGES,l0);let R9=M.isDataArrayTexture||M.isData3DTexture,j9=w.isDataArrayTexture||w.isData3DTexture;if(M.isDepthTexture){let i0=j0.get(M),LJ=j0.get(w),cJ=j0.get(i0.__renderTarget),HJ=j0.get(LJ.__renderTarget);E0.bindFramebuffer(j.READ_FRAMEBUFFER,cJ.__webglFramebuffer),E0.bindFramebuffer(j.DRAW_FRAMEBUFFER,HJ.__webglFramebuffer);for(let RJ=0;RJ<O0;RJ++){if(R9)j.framebufferTextureLayer(j.READ_FRAMEBUFFER,j.COLOR_ATTACHMENT0,j0.get(M).__webglTexture,b,l0+RJ),j.framebufferTextureLayer(j.DRAW_FRAMEBUFFER,j.COLOR_ATTACHMENT0,j0.get(w).__webglTexture,U0,GJ+RJ);j.blitFramebuffer(A0,x0,A0+V0,x0+Y0,z0,d0,z0+V0,d0+Y0,j.DEPTH_BUFFER_BIT,j.NEAREST)}E0.bindFramebuffer(j.READ_FRAMEBUFFER,null),E0.bindFramebuffer(j.DRAW_FRAMEBUFFER,null)}else if(b!==0||M.isRenderTargetTexture||j0.has(M)){let i0=j0.get(M),LJ=j0.get(w);E0.bindFramebuffer(j.READ_FRAMEBUFFER,t),E0.bindFramebuffer(j.DRAW_FRAMEBUFFER,P);for(let cJ=0;cJ<O0;cJ++){if(R9)j.framebufferTextureLayer(j.READ_FRAMEBUFFER,j.COLOR_ATTACHMENT0,i0.__webglTexture,b,l0+cJ);else j.framebufferTexture2D(j.READ_FRAMEBUFFER,j.COLOR_ATTACHMENT0,j.TEXTURE_2D,i0.__webglTexture,b);if(j9)j.framebufferTextureLayer(j.DRAW_FRAMEBUFFER,j.COLOR_ATTACHMENT0,LJ.__webglTexture,U0,GJ+cJ);else j.framebufferTexture2D(j.DRAW_FRAMEBUFFER,j.COLOR_ATTACHMENT0,j.TEXTURE_2D,LJ.__webglTexture,U0);if(b!==0)j.blitFramebuffer(A0,x0,A0+V0,x0+Y0,z0,d0,z0+V0,d0+Y0,j.COLOR_BUFFER_BIT,j.NEAREST);else if(j9)j.copyTexSubImage3D(I0,U0,z0,d0,GJ+cJ,A0,x0,V0,Y0);else j.copyTexSubImage2D(I0,U0,z0,d0,A0,x0,V0,Y0)}E0.bindFramebuffer(j.READ_FRAMEBUFFER,null),E0.bindFramebuffer(j.DRAW_FRAMEBUFFER,null)}else if(j9)if(M.isDataTexture||M.isData3DTexture)j.texSubImage3D(I0,U0,z0,d0,GJ,V0,Y0,O0,JJ,BJ,WJ.data);else if(w.isCompressedArrayTexture)j.compressedTexSubImage3D(I0,U0,z0,d0,GJ,V0,Y0,O0,JJ,WJ.data);else j.texSubImage3D(I0,U0,z0,d0,GJ,V0,Y0,O0,JJ,BJ,WJ);else if(M.isDataTexture)j.texSubImage2D(j.TEXTURE_2D,U0,z0,d0,V0,Y0,JJ,BJ,WJ.data);else if(M.isCompressedTexture)j.compressedTexSubImage2D(j.TEXTURE_2D,U0,z0,d0,WJ.width,WJ.height,JJ,WJ.data);else j.texSubImage2D(j.TEXTURE_2D,U0,z0,d0,V0,Y0,JJ,BJ,WJ);if(E0.pixelStorei(j.UNPACK_ROW_LENGTH,wJ),E0.pixelStorei(j.UNPACK_IMAGE_HEIGHT,o0),E0.pixelStorei(j.UNPACK_SKIP_PIXELS,S9),E0.pixelStorei(j.UNPACK_SKIP_ROWS,zJ),E0.pixelStorei(j.UNPACK_SKIP_IMAGES,u8),U0===0&&w.generateMipmaps===!0&&w.mipmapsAutoUpdate===!0)j.generateMipmap(I0);E0.unbindTexture()},this.initRenderTarget=function(M){if(j0.get(M).__webglFramebuffer===void 0)b0.setupRenderTarget(M)},this.initTexture=function(M){if(M.isCubeTexture)b0.setTextureCube(M,0);else if(M.isData3DTexture)b0.setTexture3D(M,0);else if(M.isDataArrayTexture||M.isCompressedArrayTexture)b0.setTexture2DArray(M,0);else b0.setTexture2D(M,0);E0.unbindTexture()},this.resetState=function(){c=0,o=0,v=null,E0.reset(),W0.reset()},typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return LQ}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(J){this._outputColorSpace=J;let Q=this.getContext();Q.drawingBufferColorSpace=u0._getDrawingBufferColorSpace(J),Q.unpackColorSpace=u0._getUnpackColorSpace()}}function wZ(J,Q){let $=J.parentElement;if(!$)return()=>{};let W=Q.dark?"#2ab3d6":"#079fc2",Z=Q.dark?"#1cab8d":"#00866d",K=new rQ({canvas:J,alpha:!0,antialias:!0,powerPreference:"low-power"});K.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));let H=new T7,Y=new SJ(50,1,0.1,200),X=window.innerWidth<640,U=X?72:120,F=Math.PI*(3-Math.sqrt(5)),E=4.6,G=new Float32Array(U*3);for(let N0=0;N0<U;N0++){let M0=1-N0/(U-1)*2,B0=Math.sqrt(Math.max(0,1-M0*M0)),h0=F*N0,y0=0.82+Math.random()*0.36;G[N0*3]=Math.cos(h0)*B0*E*y0,G[N0*3+1]=M0*E*y0,G[N0*3+2]=Math.sin(h0)*B0*E*y0}let q=new Float32Array(U*3),k=new Float32Array(U*3),z=new Float32Array(U);for(let N0=0;N0<U;N0++)z[N0]=Math.random()*Math.PI*2;let N=new m0(W),D=new m0(Z);for(let N0=0;N0<U;N0++){let M0=Math.random()<0.68?N:D;k[N0*3]=M0.r,k[N0*3+1]=M0.g,k[N0*3+2]=M0.b}q.set(G);let I=new bJ;I.setAttribute("position",new fJ(q,3)),I.setAttribute("color",new fJ(k,3));let _=new D8({size:X?0.24:0.2,vertexColors:!0,transparent:!0,opacity:1,sizeAttenuation:!0,depthWrite:!1}),B=new h8(I,_);H.add(B);let A=new D8({size:X?0.66:0.56,vertexColors:!0,transparent:!0,opacity:Q.dark?0.3:0.24,sizeAttenuation:!0,depthWrite:!1}),T=new h8(I,A);H.add(T);let O=[],L=2.35,y=new Map;for(let N0=0;N0<U;N0++){let M0=0;for(let B0=N0+1;B0<U&&M0<3;B0++){if((y.get(B0)??0)>=3)continue;let h0=G[N0*3]-G[B0*3],y0=G[N0*3+1]-G[B0*3+1],s0=G[N0*3+2]-G[B0*3+2];if(h0*h0+y0*y0+s0*s0<L*L)O.push(N0,B0),y.set(B0,(y.get(B0)??0)+1),M0++}}let m=new bJ,S=new Float32Array(O.length*2*3);m.setAttribute("position",new fJ(S,3));let p=new f8({color:new m0(Z),transparent:!0,opacity:Q.dark?0.5:0.42,depthWrite:!1}),t=new v7(m,p);H.add(t);let P=()=>{for(let N0=0;N0<O.length;N0+=2){let M0=O[N0]*3,B0=O[N0+1]*3,h0=N0/2*6;S[h0]=q[M0],S[h0+1]=q[M0+1],S[h0+2]=q[M0+2],S[h0+3]=q[B0],S[h0+4]=q[B0+1],S[h0+5]=q[B0+2]}m.getAttribute("position").needsUpdate=!0},c={x:0,y:0},o=(N0)=>{c.x=(N0.clientX/window.innerWidth-0.5)*2,c.y=(N0.clientY/window.innerHeight-0.5)*2};if(Q.motion)window.addEventListener("mousemove",o,{passive:!0});let v={x:0,y:0,z:0,t:-10},Z0=(N0)=>{let M0=N0.clientX/window.innerWidth*2-1,B0=-(N0.clientY/window.innerHeight)*2+1,h0=Math.tan(Y.fov*Math.PI/360)*Y.position.z,y0=h0*Y.aspect;v.x=M0*y0,v.y=B0*h0,v.z=0,v.t=P0.getElapsedTime()};if(Q.motion)window.addEventListener("pointerdown",Z0,{passive:!0});let u=5.7,a=0.86,Q0=()=>{let{clientWidth:N0,clientHeight:M0}=$;if(!N0||!M0)return;if(K.setSize(N0,M0,!1),Y.aspect=N0/M0,Y.position.z=u*M0/(a*Math.min(N0,M0)*Math.tan(Y.fov*Math.PI/360)),Y.updateProjectionMatrix(),Y.lookAt(0,0,0),!Q.motion)K.render(H,Y)};Q0();let L0=new ResizeObserver(Q0);L0.observe($);let i=!document.hidden,J0=()=>{i=!document.hidden};document.addEventListener("visibilitychange",J0);let R0=new IntersectionObserver((N0)=>{i=!document.hidden&&N0.some((M0)=>M0.isIntersecting)});R0.observe($);let P0=new p7,w0=0;if(!Q.motion)return P(),K.render(H,Y),()=>{L0.disconnect(),R0.disconnect(),document.removeEventListener("visibilitychange",J0),I.dispose(),m.dispose(),B.material.dispose(),A.dispose(),t.material.dispose(),K.dispose()};let k0=()=>{if(w0=requestAnimationFrame(k0),!i)return;let N0=P0.getElapsedTime();for(let s0=0;s0<U;s0++){let n0=s0*3,UJ=Math.sin(N0*0.9+z[s0])*0.12;q[n0]=G[n0],q[n0+1]=G[n0+1]+UJ,q[n0+2]=G[n0+2]}let M0=N0-v.t,B0=Math.max(0,1-M0/1.6),h0=M0*5.2;if(B0>0)for(let s0=0;s0<U;s0++){let n0=s0*3,UJ=q[n0]-v.x,kJ=q[n0+1]-v.y,ZJ=q[n0+2]-v.z,YJ=Math.sqrt(UJ*UJ+kJ*kJ+ZJ*ZJ)||0.001;if(Math.abs(YJ-h0)<1.1){let FJ=B0*0.5*(1.1-Math.abs(YJ-h0));q[n0]+=UJ/YJ*FJ,q[n0+1]+=kJ/YJ*FJ,q[n0+2]+=ZJ/YJ*FJ}}I.getAttribute("position").needsUpdate=!0,P();let y0=B.rotation;y0.y=N0*0.06+c.x*0.16,y0.x=Math.sin(N0*0.11)*0.07+c.y*0.1,t.rotation.copy(y0),T.rotation.copy(y0),K.render(H,Y)};return k0(),()=>{cancelAnimationFrame(w0),L0.disconnect(),R0.disconnect(),window.removeEventListener("mousemove",o),window.removeEventListener("pointerdown",Z0),document.removeEventListener("visibilitychange",J0),I.dispose(),m.dispose(),B.material.dispose(),A.dispose(),t.material.dispose(),K.dispose()}}Object.assign(globalThis,{HeroNetLib:{mountHeroNet:wZ}});})();
