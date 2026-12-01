(()=>{var{defineProperty:o7,getOwnPropertyNames:hZ,getOwnPropertyDescriptor:bZ}=Object,xZ=Object.prototype.hasOwnProperty;function gZ(J){return this[J]}var pZ=(J)=>{var Q=(X$??=new WeakMap).get(J),$;if(Q)return Q;if(Q=o7({},"__esModule",{value:!0}),J&&typeof J==="object"||typeof J==="function"){for(var W of hZ(J))if(!xZ.call(Q,W))o7(Q,W,{get:gZ.bind(J,W),enumerable:!($=bZ(J,W))||$.enumerable})}return X$.set(J,Q),Q},X$;var mZ=(J)=>J;function lZ(J,Q){this[J]=mZ.bind(null,Q)}var dZ=(J,Q)=>{for(var $ in Q)o7(J,$,{get:Q[$],enumerable:!0,configurable:!0,set:lZ.bind(Q,$)})};var qG={};dZ(qG,{mountHeroNet:()=>TZ});var h$="187";var b$=0,k6=1,x$=2;var _8=1,g$=2,G8=3,N8=0,vJ=1,tJ=2,b9=0,P8=1,L6=2,V6=3,B6=4,p$=5;var E8=100,m$=101,l$=102,d$=103,u$=104,c$=200,n$=201,s$=202,i$=203,o$=204,a$=205,r$=206,t$=207,e$=208,JW=209,QW=210,$W=211,WW=212,ZW=213,KW=214,HW=0,YW=1,XW=2,z6=3,UW=4,GW=5,NW=6,EW=7,qW=0,FW=1,DW=2,eJ=0,I6=1,A6=2,_6=3,P6=4,C6=5,w6=6,T6=7;var C8=301,q8=302,M7=303,k7=304,OW=1000,L7=1001,RW=1002,I9=1003,MW=1004;var w8=1005;var lJ=1006,V7=1007;var A9=1008;var oJ=1009,kW=1010,LW=1011,T8=1012,S6=1013,_9=1014,N9=1015,J9=1016,j6=1017,y6=1018,x9=1020,VW=35902,BW=35899,zW=1021,IW=1022,E9=1023,F8=1026,P9=1027,AW=1028,v6=1029,g9=1030,f6=1031;var h6=1033,B7=33776,z7=33777,I7=33778,A7=33779,b6=35840,x6=35841,g6=35842,p6=35843,m6=36196,l6=37492,d6=37496,u6=37488,c6=37489,_7=37490,n6=37491,s6=37808,i6=37809,o6=37810,a6=37811,r6=37812,t6=37813,e6=37814,JQ=37815,QQ=37816,$Q=37817,WQ=37818,ZQ=37819,KQ=37820,HQ=37821,YQ=36492,XQ=36494,UQ=36495,GQ=36283,NQ=36284,P7=36285,EQ=36286;var qQ=0,_W=1,p9="",PW="srgb",FQ="srgb-linear",DQ="linear",HJ="srgb";var CW=512,wW=513,TW=514,OQ=515,SW=516,jW=517,RQ=518,MQ=519;var kQ="300 es",LQ=2000;function uZ(J){for(let Q=J.length-1;Q>=0;--Q)if(J[Q]>=65535)return!0;return!1}function cZ(J){return ArrayBuffer.isView(J)&&!(J instanceof DataView)}function A8(J){return document.createElementNS("http://www.w3.org/1999/xhtml",J)}function yW(){let J=A8("canvas");return J.style.display="block",J}var U$={},X8=null;function VQ(...J){let Q="THREE."+J.shift();if(X8)X8("log",Q,...J);else console.log(Q,...J)}function vW(J){let Q=J[0];if(typeof Q==="string"&&Q.startsWith("TSL:")){let $=J[1];if($&&$.isStackTrace)J[0]+=" "+$.getLocation();else J[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return J}function S0(...J){J=vW(J);let Q="THREE."+J.shift();if(X8)X8("warn",Q,...J);else{let $=J[0];if($&&$.isStackTrace)console.warn($.getError(Q));else console.warn(Q,...J)}}function v0(...J){J=vW(J);let Q="THREE."+J.shift();if(X8)X8("error",Q,...J);else{let $=J[0];if($&&$.isStackTrace)console.error($.getError(Q));else console.error(Q,...J)}}function I8(...J){let Q=J.join(" ");if(Q in U$)return;U$[Q]=!0,S0(...J)}function fW(J,Q,$){return new Promise(function(W,Z){function K(){switch(J.clientWaitSync(Q,J.SYNC_FLUSH_COMMANDS_BIT,0)){case J.WAIT_FAILED:Z();break;case J.TIMEOUT_EXPIRED:setTimeout(K,$);break;default:W()}}setTimeout(K,$)})}var hW={[0]:0,[2]:6,[4]:4,[3]:5,[1]:1,[6]:2,[7]:7,[5]:3};class q9{addEventListener(J,Q){if(this._listeners===void 0)this._listeners={};let $=this._listeners;if($[J]===void 0)$[J]=[];if($[J].indexOf(Q)===-1)$[J].push(Q)}hasEventListener(J,Q){let $=this._listeners;if($===void 0)return!1;return $[J]!==void 0&&$[J].indexOf(Q)!==-1}removeEventListener(J,Q){let $=this._listeners;if($===void 0)return;let W=$[J];if(W!==void 0){let Z=W.indexOf(Q);if(Z!==-1)W.splice(Z,1)}}dispatchEvent(J){let Q=this._listeners;if(Q===void 0)return;let $=Q[J.type];if($!==void 0){J.target=this;let W=$.slice(0);for(let Z=0,K=W.length;Z<K;Z++)W[Z].call(this,J);J.target=null}}}var _J=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var a7=Math.PI/180,D7=180/Math.PI;function S8(){let J=Math.random()*4294967295|0,Q=Math.random()*4294967295|0,$=Math.random()*4294967295|0,W=Math.random()*4294967295|0;return(_J[J&255]+_J[J>>8&255]+_J[J>>16&255]+_J[J>>24&255]+"-"+_J[Q&255]+_J[Q>>8&255]+"-"+_J[Q>>16&15|64]+_J[Q>>24&255]+"-"+_J[$&63|128]+_J[$>>8&255]+"-"+_J[$>>16&255]+_J[$>>24&255]+_J[W&255]+_J[W>>8&255]+_J[W>>16&255]+_J[W>>24&255]).toLowerCase()}function s0(J,Q,$){return Math.max(Q,Math.min($,J))}function nZ(J,Q){return(J%Q+Q)%Q}function r7(J,Q,$){return(1-$)*J+$*Q}function bW(J){return Math.pow(2,Math.floor(Math.log(J)/Math.LN2))}function BQ(J){switch(J.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function sZ(J,Q){if(Q.constructor===Float32Array)return J;let $=BQ(Q);if($===void 0)throw Error("THREE.MathUtils: Invalid component type.");return Math.max(J/$,-1)}function iZ(J,Q){if(Q.constructor===Float32Array)return J;let $=BQ(Q);if($===void 0)throw Error("THREE.MathUtils: Invalid component type.");return Math.round(J*$)}class JJ{static{this.prototype.isVector2=!0}constructor(J=0,Q=0){this.x=J,this.y=Q}get width(){return this.x}set width(J){this.x=J}get height(){return this.y}set height(J){this.y=J}set(J,Q){return this.x=J,this.y=Q,this}setScalar(J){return this.x=J,this.y=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;default:throw Error("THREE.Vector2: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;default:throw Error("THREE.Vector2: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y)}copy(J){return this.x=J.x,this.y=J.y,this}add(J){return this.x+=J.x,this.y+=J.y,this}addScalar(J){return this.x+=J,this.y+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this}subScalar(J){return this.x-=J,this.y-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this}multiply(J){return this.x*=J.x,this.y*=J.y,this}multiplyScalar(J){return this.x*=J,this.y*=J,this}divide(J){return this.x/=J.x,this.y/=J.y,this}divideScalar(J){return this.multiplyScalar(1/J)}applyMatrix3(J){let Q=this.x,$=this.y,W=J.elements;return this.x=W[0]*Q+W[3]*$+W[6],this.y=W[1]*Q+W[4]*$+W[7],this}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this}clamp(J,Q){return this.x=s0(this.x,J.x,Q.x),this.y=s0(this.y,J.y,Q.y),this}clampScalar(J,Q){return this.x=s0(this.x,J,Q),this.y=s0(this.y,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(s0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(J){return this.x*J.x+this.y*J.y}cross(J){return this.x*J.y-this.y*J.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(J){let Q=Math.sqrt(this.lengthSq()*J.lengthSq());if(Q===0)return Math.PI/2;let $=this.dot(J)/Q;return Math.acos(s0($,-1,1))}distanceTo(J){return Math.sqrt(this.distanceToSquared(J))}distanceToSquared(J){let Q=this.x-J.x,$=this.y-J.y;return Q*Q+$*$}manhattanDistanceTo(J){return Math.abs(this.x-J.x)+Math.abs(this.y-J.y)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this}equals(J){return J.x===this.x&&J.y===this.y}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this}rotateAround(J,Q){let $=Math.cos(Q),W=Math.sin(Q),Z=this.x-J.x,K=this.y-J.y;return this.x=Z*$-K*W+J.x,this.y=Z*W+K*$+J.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class F9{constructor(J=0,Q=0,$=0,W=1){this.isQuaternion=!0,this._x=J,this._y=Q,this._z=$,this._w=W}static slerpFlat(J,Q,$,W,Z,K,H){let Y=$[W+0],X=$[W+1],U=$[W+2],q=$[W+3],N=Z[K+0],G=Z[K+1],D=Z[K+2],k=Z[K+3];if(q!==k||Y!==N||X!==G||U!==D){let B=Y*N+X*G+U*D+q*k;if(B<0)N=-N,G=-G,D=-D,k=-k,B=-B;let E=1-H;if(B<0.9995){let F=Math.acos(B),I=Math.sin(F);E=Math.sin(E*F)/I,H=Math.sin(H*F)/I,Y=Y*E+N*H,X=X*E+G*H,U=U*E+D*H,q=q*E+k*H}else{Y=Y*E+N*H,X=X*E+G*H,U=U*E+D*H,q=q*E+k*H;let F=1/Math.sqrt(Y*Y+X*X+U*U+q*q);Y*=F,X*=F,U*=F,q*=F}}J[Q]=Y,J[Q+1]=X,J[Q+2]=U,J[Q+3]=q}static multiplyQuaternionsFlat(J,Q,$,W,Z,K){let H=$[W],Y=$[W+1],X=$[W+2],U=$[W+3],q=Z[K],N=Z[K+1],G=Z[K+2],D=Z[K+3];return J[Q]=H*D+U*q+Y*G-X*N,J[Q+1]=Y*D+U*N+X*q-H*G,J[Q+2]=X*D+U*G+H*N-Y*q,J[Q+3]=U*D-H*q-Y*N-X*G,J}get x(){return this._x}set x(J){this._x=J,this._onChangeCallback()}get y(){return this._y}set y(J){this._y=J,this._onChangeCallback()}get z(){return this._z}set z(J){this._z=J,this._onChangeCallback()}get w(){return this._w}set w(J){this._w=J,this._onChangeCallback()}set(J,Q,$,W){return this._x=J,this._y=Q,this._z=$,this._w=W,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(J){return this._x=J.x,this._y=J.y,this._z=J.z,this._w=J.w,this._onChangeCallback(),this}setFromEuler(J,Q=!0){let{_x:$,_y:W,_z:Z,_order:K}=J,H=Math.cos,Y=Math.sin,X=H($/2),U=H(W/2),q=H(Z/2),N=Y($/2),G=Y(W/2),D=Y(Z/2);switch(K){case"XYZ":this._x=N*U*q+X*G*D,this._y=X*G*q-N*U*D,this._z=X*U*D+N*G*q,this._w=X*U*q-N*G*D;break;case"YXZ":this._x=N*U*q+X*G*D,this._y=X*G*q-N*U*D,this._z=X*U*D-N*G*q,this._w=X*U*q+N*G*D;break;case"ZXY":this._x=N*U*q-X*G*D,this._y=X*G*q+N*U*D,this._z=X*U*D+N*G*q,this._w=X*U*q-N*G*D;break;case"ZYX":this._x=N*U*q-X*G*D,this._y=X*G*q+N*U*D,this._z=X*U*D-N*G*q,this._w=X*U*q+N*G*D;break;case"YZX":this._x=N*U*q+X*G*D,this._y=X*G*q+N*U*D,this._z=X*U*D-N*G*q,this._w=X*U*q-N*G*D;break;case"XZY":this._x=N*U*q-X*G*D,this._y=X*G*q-N*U*D,this._z=X*U*D+N*G*q,this._w=X*U*q+N*G*D;break;default:S0("Quaternion: .setFromEuler() encountered an unknown order: "+K)}if(Q===!0)this._onChangeCallback();return this}setFromAxisAngle(J,Q){let $=Q/2,W=Math.sin($);return this._x=J.x*W,this._y=J.y*W,this._z=J.z*W,this._w=Math.cos($),this._onChangeCallback(),this}setFromRotationMatrix(J){let Q=J.elements,$=Q[0],W=Q[4],Z=Q[8],K=Q[1],H=Q[5],Y=Q[9],X=Q[2],U=Q[6],q=Q[10],N=$+H+q;if(N>0){let G=0.5/Math.sqrt(N+1);this._w=0.25/G,this._x=(U-Y)*G,this._y=(Z-X)*G,this._z=(K-W)*G}else if($>H&&$>q){let G=2*Math.sqrt(1+$-H-q);this._w=(U-Y)/G,this._x=0.25*G,this._y=(W+K)/G,this._z=(Z+X)/G}else if(H>q){let G=2*Math.sqrt(1+H-$-q);this._w=(Z-X)/G,this._x=(W+K)/G,this._y=0.25*G,this._z=(Y+U)/G}else{let G=2*Math.sqrt(1+q-$-H);this._w=(K-W)/G,this._x=(Z+X)/G,this._y=(Y+U)/G,this._z=0.25*G}return this._onChangeCallback(),this}setFromUnitVectors(J,Q){let $=J.dot(Q)+1;if($<0.00000001)if($=0,Math.abs(J.x)>Math.abs(J.z))this._x=-J.y,this._y=J.x,this._z=0,this._w=$;else this._x=0,this._y=-J.z,this._z=J.y,this._w=$;else this._x=J.y*Q.z-J.z*Q.y,this._y=J.z*Q.x-J.x*Q.z,this._z=J.x*Q.y-J.y*Q.x,this._w=$;return this.normalize()}angleTo(J){return 2*Math.acos(Math.abs(s0(this.dot(J),-1,1)))}rotateTowards(J,Q){let $=this.angleTo(J);if($===0)return this;let W=Math.min(1,Q/$);return this.slerp(J,W),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(J){return this._x*J._x+this._y*J._y+this._z*J._z+this._w*J._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let J=this.length();if(J===0)this._x=0,this._y=0,this._z=0,this._w=1;else J=1/J,this._x=this._x*J,this._y=this._y*J,this._z=this._z*J,this._w=this._w*J;return this._onChangeCallback(),this}multiply(J){return this.multiplyQuaternions(this,J)}premultiply(J){return this.multiplyQuaternions(J,this)}multiplyQuaternions(J,Q){let{_x:$,_y:W,_z:Z,_w:K}=J,H=Q._x,Y=Q._y,X=Q._z,U=Q._w;return this._x=$*U+K*H+W*X-Z*Y,this._y=W*U+K*Y+Z*H-$*X,this._z=Z*U+K*X+$*Y-W*H,this._w=K*U-$*H-W*Y-Z*X,this._onChangeCallback(),this}slerp(J,Q){let{_x:$,_y:W,_z:Z,_w:K}=J,H=this.dot(J);if(H<0)$=-$,W=-W,Z=-Z,K=-K,H=-H;let Y=1-Q;if(H<0.9995){let X=Math.acos(H),U=Math.sin(X);Y=Math.sin(Y*X)/U,Q=Math.sin(Q*X)/U,this._x=this._x*Y+$*Q,this._y=this._y*Y+W*Q,this._z=this._z*Y+Z*Q,this._w=this._w*Y+K*Q,this._onChangeCallback()}else this._x=this._x*Y+$*Q,this._y=this._y*Y+W*Q,this._z=this._z*Y+Z*Q,this._w=this._w*Y+K*Q,this.normalize();return this}slerpQuaternions(J,Q,$){return this.copy(J).slerp(Q,$)}random(){let J=2*Math.PI*Math.random(),Q=2*Math.PI*Math.random(),$=Math.random(),W=Math.sqrt(1-$),Z=Math.sqrt($);return this.set(W*Math.sin(J),W*Math.cos(J),Z*Math.sin(Q),Z*Math.cos(Q))}equals(J){return J._x===this._x&&J._y===this._y&&J._z===this._z&&J._w===this._w}fromArray(J,Q=0){return this._x=J[Q],this._y=J[Q+1],this._z=J[Q+2],this._w=J[Q+3],this._onChangeCallback(),this}toArray(J=[],Q=0){return J[Q]=this._x,J[Q+1]=this._y,J[Q+2]=this._z,J[Q+3]=this._w,J}fromBufferAttribute(J,Q){return this._x=J.getX(Q),this._y=J.getY(Q),this._z=J.getZ(Q),this._w=J.getW(Q),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(J){return this._onChangeCallback=J,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class x{static{this.prototype.isVector3=!0}constructor(J=0,Q=0,$=0){this.x=J,this.y=Q,this.z=$}set(J,Q,$){if($===void 0)$=this.z;return this.x=J,this.y=Q,this.z=$,this}setScalar(J){return this.x=J,this.y=J,this.z=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setZ(J){return this.z=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;case 2:this.z=Q;break;default:throw Error("THREE.Vector3: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error("THREE.Vector3: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(J){return this.x=J.x,this.y=J.y,this.z=J.z,this}add(J){return this.x+=J.x,this.y+=J.y,this.z+=J.z,this}addScalar(J){return this.x+=J,this.y+=J,this.z+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this.z=J.z+Q.z,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this.z+=J.z*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this.z-=J.z,this}subScalar(J){return this.x-=J,this.y-=J,this.z-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this.z=J.z-Q.z,this}multiply(J){return this.x*=J.x,this.y*=J.y,this.z*=J.z,this}multiplyScalar(J){return this.x*=J,this.y*=J,this.z*=J,this}multiplyVectors(J,Q){return this.x=J.x*Q.x,this.y=J.y*Q.y,this.z=J.z*Q.z,this}applyEuler(J){return this.applyQuaternion(G$.setFromEuler(J))}applyAxisAngle(J,Q){return this.applyQuaternion(G$.setFromAxisAngle(J,Q))}applyMatrix3(J){let Q=this.x,$=this.y,W=this.z,Z=J.elements;return this.x=Z[0]*Q+Z[3]*$+Z[6]*W,this.y=Z[1]*Q+Z[4]*$+Z[7]*W,this.z=Z[2]*Q+Z[5]*$+Z[8]*W,this}applyNormalMatrix(J){return this.applyMatrix3(J).normalize()}applyMatrix4(J){let Q=this.x,$=this.y,W=this.z,Z=J.elements,K=1/(Z[3]*Q+Z[7]*$+Z[11]*W+Z[15]);return this.x=(Z[0]*Q+Z[4]*$+Z[8]*W+Z[12])*K,this.y=(Z[1]*Q+Z[5]*$+Z[9]*W+Z[13])*K,this.z=(Z[2]*Q+Z[6]*$+Z[10]*W+Z[14])*K,this}applyQuaternion(J){let Q=this.x,$=this.y,W=this.z,Z=J.x,K=J.y,H=J.z,Y=J.w,X=2*(K*W-H*$),U=2*(H*Q-Z*W),q=2*(Z*$-K*Q);return this.x=Q+Y*X+K*q-H*U,this.y=$+Y*U+H*X-Z*q,this.z=W+Y*q+Z*U-K*X,this}project(J){return this.applyMatrix4(J.matrixWorldInverse).applyMatrix4(J.projectionMatrix)}unproject(J){return this.applyMatrix4(J.projectionMatrixInverse).applyMatrix4(J.matrixWorld)}transformDirection(J){let Q=this.x,$=this.y,W=this.z,Z=J.elements;return this.x=Z[0]*Q+Z[4]*$+Z[8]*W,this.y=Z[1]*Q+Z[5]*$+Z[9]*W,this.z=Z[2]*Q+Z[6]*$+Z[10]*W,this.normalize()}divide(J){return this.x/=J.x,this.y/=J.y,this.z/=J.z,this}divideScalar(J){return this.multiplyScalar(1/J)}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this.z=Math.min(this.z,J.z),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this.z=Math.max(this.z,J.z),this}clamp(J,Q){return this.x=s0(this.x,J.x,Q.x),this.y=s0(this.y,J.y,Q.y),this.z=s0(this.z,J.z,Q.z),this}clampScalar(J,Q){return this.x=s0(this.x,J,Q),this.y=s0(this.y,J,Q),this.z=s0(this.z,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(s0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(J){return this.x*J.x+this.y*J.y+this.z*J.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this.z+=(J.z-this.z)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this.z=J.z+(Q.z-J.z)*$,this}cross(J){return this.crossVectors(this,J)}crossVectors(J,Q){let{x:$,y:W,z:Z}=J,K=Q.x,H=Q.y,Y=Q.z;return this.x=W*Y-Z*H,this.y=Z*K-$*Y,this.z=$*H-W*K,this}projectOnVector(J){let Q=J.lengthSq();if(Q===0)return this.set(0,0,0);let $=J.dot(this)/Q;return this.copy(J).multiplyScalar($)}projectOnPlane(J){return t7.copy(this).projectOnVector(J),this.sub(t7)}reflect(J){return this.sub(t7.copy(J).multiplyScalar(2*this.dot(J)))}angleTo(J){let Q=Math.sqrt(this.lengthSq()*J.lengthSq());if(Q===0)return Math.PI/2;let $=this.dot(J)/Q;return Math.acos(s0($,-1,1))}distanceTo(J){return Math.sqrt(this.distanceToSquared(J))}distanceToSquared(J){let Q=this.x-J.x,$=this.y-J.y,W=this.z-J.z;return Q*Q+$*$+W*W}manhattanDistanceTo(J){return Math.abs(this.x-J.x)+Math.abs(this.y-J.y)+Math.abs(this.z-J.z)}setFromSpherical(J){return this.setFromSphericalCoords(J.radius,J.phi,J.theta)}setFromSphericalCoords(J,Q,$){let W=Math.sin(Q)*J;return this.x=W*Math.sin($),this.y=Math.cos(Q)*J,this.z=W*Math.cos($),this}setFromCylindrical(J){return this.setFromCylindricalCoords(J.radius,J.theta,J.y)}setFromCylindricalCoords(J,Q,$){return this.x=J*Math.sin(Q),this.y=$,this.z=J*Math.cos(Q),this}setFromMatrixPosition(J){let Q=J.elements;return this.x=Q[12],this.y=Q[13],this.z=Q[14],this}setFromMatrixScale(J){let Q=this.setFromMatrixColumn(J,0).length(),$=this.setFromMatrixColumn(J,1).length(),W=this.setFromMatrixColumn(J,2).length();return this.x=Q,this.y=$,this.z=W,this}setFromMatrixColumn(J,Q){return this.fromArray(J.elements,Q*4)}setFromMatrix3Column(J,Q){return this.fromArray(J.elements,Q*3)}setFromEuler(J){return this.x=J._x,this.y=J._y,this.z=J._z,this}setFromColor(J){return this.x=J.r,this.y=J.g,this.z=J.b,this}equals(J){return J.x===this.x&&J.y===this.y&&J.z===this.z}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this.z=J[Q+2],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J[Q+2]=this.z,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this.z=J.getZ(Q),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let J=Math.random()*Math.PI*2,Q=Math.random()*2-1,$=Math.sqrt(1-Q*Q);return this.x=$*Math.cos(J),this.y=Q,this.z=$*Math.sin(J),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}var t7=new x,G$=new F9;class b0{static{this.prototype.isMatrix3=!0}constructor(J,Q,$,W,Z,K,H,Y,X){if(this.elements=[1,0,0,0,1,0,0,0,1],J!==void 0)this.set(J,Q,$,W,Z,K,H,Y,X)}set(J,Q,$,W,Z,K,H,Y,X){let U=this.elements;return U[0]=J,U[1]=W,U[2]=H,U[3]=Q,U[4]=Z,U[5]=Y,U[6]=$,U[7]=K,U[8]=X,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(J){let Q=this.elements,$=J.elements;return Q[0]=$[0],Q[1]=$[1],Q[2]=$[2],Q[3]=$[3],Q[4]=$[4],Q[5]=$[5],Q[6]=$[6],Q[7]=$[7],Q[8]=$[8],this}extractBasis(J,Q,$){return J.setFromMatrix3Column(this,0),Q.setFromMatrix3Column(this,1),$.setFromMatrix3Column(this,2),this}setFromMatrix4(J){let Q=J.elements;return this.set(Q[0],Q[4],Q[8],Q[1],Q[5],Q[9],Q[2],Q[6],Q[10]),this}multiply(J){return this.multiplyMatrices(this,J)}premultiply(J){return this.multiplyMatrices(J,this)}multiplyMatrices(J,Q){let $=J.elements,W=Q.elements,Z=this.elements,K=$[0],H=$[3],Y=$[6],X=$[1],U=$[4],q=$[7],N=$[2],G=$[5],D=$[8],k=W[0],B=W[3],E=W[6],F=W[1],I=W[4],A=W[7],z=W[2],_=W[5],T=W[8];return Z[0]=K*k+H*F+Y*z,Z[3]=K*B+H*I+Y*_,Z[6]=K*E+H*A+Y*T,Z[1]=X*k+U*F+q*z,Z[4]=X*B+U*I+q*_,Z[7]=X*E+U*A+q*T,Z[2]=N*k+G*F+D*z,Z[5]=N*B+G*I+D*_,Z[8]=N*E+G*A+D*T,this}multiplyScalar(J){let Q=this.elements;return Q[0]*=J,Q[3]*=J,Q[6]*=J,Q[1]*=J,Q[4]*=J,Q[7]*=J,Q[2]*=J,Q[5]*=J,Q[8]*=J,this}determinant(){let J=this.elements,Q=J[0],$=J[1],W=J[2],Z=J[3],K=J[4],H=J[5],Y=J[6],X=J[7],U=J[8];return Q*K*U-Q*H*X-$*Z*U+$*H*Y+W*Z*X-W*K*Y}invert(){let J=this.elements,Q=J[0],$=J[1],W=J[2],Z=J[3],K=J[4],H=J[5],Y=J[6],X=J[7],U=J[8],q=U*K-H*X,N=H*Y-U*Z,G=X*Z-K*Y,D=Q*q+$*N+W*G;if(D===0)return this.set(0,0,0,0,0,0,0,0,0);let k=1/D;return J[0]=q*k,J[1]=(W*X-U*$)*k,J[2]=(H*$-W*K)*k,J[3]=N*k,J[4]=(U*Q-W*Y)*k,J[5]=(W*Z-H*Q)*k,J[6]=G*k,J[7]=($*Y-X*Q)*k,J[8]=(K*Q-$*Z)*k,this}transpose(){let J,Q=this.elements;return J=Q[1],Q[1]=Q[3],Q[3]=J,J=Q[2],Q[2]=Q[6],Q[6]=J,J=Q[5],Q[5]=Q[7],Q[7]=J,this}getNormalMatrix(J){return this.setFromMatrix4(J).invert().transpose()}transposeIntoArray(J){let Q=this.elements;return J[0]=Q[0],J[1]=Q[3],J[2]=Q[6],J[3]=Q[1],J[4]=Q[4],J[5]=Q[7],J[6]=Q[2],J[7]=Q[5],J[8]=Q[8],this}setUvTransform(J,Q,$,W,Z,K,H){let Y=Math.cos(Z),X=Math.sin(Z);return this.set($*Y,$*X,-$*(Y*K+X*H)+K+J,-W*X,W*Y,-W*(-X*K+Y*H)+H+Q,0,0,1),this}scale(J,Q){return I8("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(e7.makeScale(J,Q)),this}rotate(J){return I8("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(e7.makeRotation(-J)),this}translate(J,Q){return I8("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(e7.makeTranslation(J,Q)),this}makeTranslation(J,Q){if(J.isVector2)this.set(1,0,J.x,0,1,J.y,0,0,1);else this.set(1,0,J,0,1,Q,0,0,1);return this}makeRotation(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,-$,0,$,Q,0,0,0,1),this}makeScale(J,Q){return this.set(J,0,0,0,Q,0,0,0,1),this}equals(J){let Q=this.elements,$=J.elements;for(let W=0;W<9;W++)if(Q[W]!==$[W])return!1;return!0}fromArray(J,Q=0){for(let $=0;$<9;$++)this.elements[$]=J[$+Q];return this}toArray(J=[],Q=0){let $=this.elements;return J[Q]=$[0],J[Q+1]=$[1],J[Q+2]=$[2],J[Q+3]=$[3],J[Q+4]=$[4],J[Q+5]=$[5],J[Q+6]=$[6],J[Q+7]=$[7],J[Q+8]=$[8],J}clone(){return new this.constructor().fromArray(this.elements)}}var e7=new b0,N$=new b0().set(0.4123908,0.3575843,0.1804808,0.212639,0.7151687,0.0721923,0.0193308,0.1191948,0.9505322),E$=new b0().set(3.2409699,-1.5373832,-0.4986108,-0.9692436,1.8759675,0.0415551,0.0556301,-0.203977,1.0569715);function oZ(){let J={enabled:!0,workingColorSpace:"srgb-linear",spaces:{},convert:function(Z,K,H){if(this.enabled===!1||K===H||!K||!H)return Z;if(this.spaces[K].transfer==="srgb")Z.r=G9(Z.r),Z.g=G9(Z.g),Z.b=G9(Z.b);if(this.spaces[K].primaries!==this.spaces[H].primaries)Z.applyMatrix3(this.spaces[K].toXYZ),Z.applyMatrix3(this.spaces[H].fromXYZ);if(this.spaces[H].transfer==="srgb")Z.r=Y8(Z.r),Z.g=Y8(Z.g),Z.b=Y8(Z.b);return Z},workingToColorSpace:function(Z,K){return this.convert(Z,this.workingColorSpace,K)},colorSpaceToWorking:function(Z,K){return this.convert(Z,K,this.workingColorSpace)},getPrimaries:function(Z){return this.spaces[Z].primaries},getTransfer:function(Z){if(Z==="")return"linear";return this.spaces[Z].transfer},getToneMappingMode:function(Z){return this.spaces[Z].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(Z,K=this.workingColorSpace){return Z.fromArray(this.spaces[K].luminanceCoefficients)},define:function(Z){Object.assign(this.spaces,Z)},_getMatrix:function(Z,K,H){return Z.copy(this.spaces[H].fromXYZ).multiply(this.spaces[K].toXYZ)},_getDrawingBufferColorSpace:function(Z){return this.spaces[Z].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(Z=this.workingColorSpace){return this.spaces[Z].workingColorSpaceConfig.unpackColorSpace}},Q=[0.64,0.33,0.3,0.6,0.15,0.06],$=[0.2126,0.7152,0.0722],W=[0.3127,0.329];return J.define({["srgb-linear"]:{primaries:Q,whitePoint:W,transfer:"linear",toXYZ:N$,fromXYZ:E$,luminanceCoefficients:$,workingColorSpaceConfig:{unpackColorSpace:"srgb"},outputColorSpaceConfig:{drawingBufferColorSpace:"srgb"}},["srgb"]:{primaries:Q,whitePoint:W,transfer:"srgb",toXYZ:N$,fromXYZ:E$,luminanceCoefficients:$,outputColorSpaceConfig:{drawingBufferColorSpace:"srgb"}}}),J}var n0=oZ();function G9(J){return J<0.04045?J*0.0773993808:Math.pow(J*0.9478672986+0.0521327014,2.4)}function Y8(J){return J<0.0031308?J*12.92:1.055*Math.pow(J,0.41666)-0.055}var s9;class zQ{static getDataURL(J,Q="image/png"){if(/^data:/i.test(J.src))return J.src;if(typeof HTMLCanvasElement>"u")return J.src;let $;if(J instanceof HTMLCanvasElement)$=J;else{if(s9===void 0)s9=A8("canvas");s9.width=J.width,s9.height=J.height;let W=s9.getContext("2d");if(J instanceof ImageData)W.putImageData(J,0,0);else W.drawImage(J,0,0,J.width,J.height);$=s9}return $.toDataURL(Q)}static sRGBToLinear(J){if(typeof HTMLImageElement<"u"&&J instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&J instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&J instanceof ImageBitmap){let Q=A8("canvas");Q.width=J.width,Q.height=J.height;let $=Q.getContext("2d");$.drawImage(J,0,0,J.width,J.height);let W=$.getImageData(0,0,J.width,J.height),Z=W.data;for(let K=0;K<Z.length;K++)Z[K]=G9(Z[K]/255)*255;return $.putImageData(W,0,0),Q}else if(J.data){let Q=J.data.slice(0);for(let $=0;$<Q.length;$++)if(Q instanceof Uint8Array||Q instanceof Uint8ClampedArray)Q[$]=Math.floor(G9(Q[$]/255)*255);else Q[$]=G9(Q[$]);return{data:Q,width:J.width,height:J.height}}else return S0("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),J}}var aZ=0;class j8{constructor(J=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:aZ++}),this.uuid=S8(),this.data=J,this.dataReady=!0,this.version=0}getSize(J){let Q=this.data;if(typeof HTMLVideoElement<"u"&&Q instanceof HTMLVideoElement)J.set(Q.videoWidth,Q.videoHeight,0);else if(typeof VideoFrame<"u"&&Q instanceof VideoFrame)J.set(Q.displayWidth,Q.displayHeight,0);else if(Q!==null)J.set(Q.width||0,Q.height||0,Q.depth||0);else J.set(0,0,0);return J}set needsUpdate(J){if(J===!0)this.version++}toJSON(J){let Q=J===void 0||typeof J==="string";if(!Q&&J.images[this.uuid]!==void 0)return J.images[this.uuid];let $={uuid:this.uuid,url:""},W=this.data;if(W!==null){let Z;if(Array.isArray(W)){Z=[];for(let K=0,H=W.length;K<H;K++)if(W[K].isDataTexture)Z.push(J6(W[K].image));else Z.push(J6(W[K]))}else Z=J6(W);$.url=Z}if(!Q)J.images[this.uuid]=$;return $}}function J6(J){if(typeof HTMLImageElement<"u"&&J instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&J instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&J instanceof ImageBitmap)return zQ.getDataURL(J);else if(J.data)return{data:Array.from(J.data),width:J.width,height:J.height,type:J.data.constructor.name};else return S0("Texture: Unable to serialize Texture."),{}}var rZ=0,Q6=new x;class CJ extends q9{constructor(J=CJ.DEFAULT_IMAGE,Q=CJ.DEFAULT_MAPPING,$=1001,W=1001,Z=1006,K=1008,H=1023,Y=1009,X=CJ.DEFAULT_ANISOTROPY,U=""){super();this.isTexture=!0,Object.defineProperty(this,"id",{value:rZ++}),this.uuid=S8(),this.name="",this.source=new j8(J),this.mipmaps=[],this.mapping=Q,this.channel=0,this.wrapS=$,this.wrapT=W,this.magFilter=Z,this.minFilter=K,this.anisotropy=X,this.format=H,this.internalFormat=null,this.type=Y,this.offset=new JJ(0,0),this.repeat=new JJ(1,1),this.center=new JJ(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new b0,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=U,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=J&&J.depth&&J.depth>1?!0:!1,this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Q6).x}get height(){return this.source.getSize(Q6).y}get depth(){return this.source.getSize(Q6).z}get image(){return this.source.data}set image(J){this.source.data=J}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(J,Q){this.updateRanges.push({start:J,count:Q})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(J){return this.name=J.name,this.source=J.source,this.mipmaps=J.mipmaps.slice(0),this.mapping=J.mapping,this.channel=J.channel,this.wrapS=J.wrapS,this.wrapT=J.wrapT,this.magFilter=J.magFilter,this.minFilter=J.minFilter,this.anisotropy=J.anisotropy,this.format=J.format,this.internalFormat=J.internalFormat,this.type=J.type,this.normalized=J.normalized,this.offset.copy(J.offset),this.repeat.copy(J.repeat),this.center.copy(J.center),this.rotation=J.rotation,this.matrixAutoUpdate=J.matrixAutoUpdate,this.matrix.copy(J.matrix),this.generateMipmaps=J.generateMipmaps,this.mipmapsAutoUpdate=J.mipmapsAutoUpdate,this.premultiplyAlpha=J.premultiplyAlpha,this.flipY=J.flipY,this.unpackAlignment=J.unpackAlignment,this.colorSpace=J.colorSpace,this.renderTarget=J.renderTarget,this.isRenderTargetTexture=J.isRenderTargetTexture,this.isPMREMTexture=J.isPMREMTexture,this.isArrayTexture=J.isArrayTexture,this.userData=JSON.parse(JSON.stringify(J.userData)),this.needsUpdate=!0,this}setValues(J){for(let Q in J){let $=J[Q];if($===void 0){S0(`Texture.setValues(): parameter '${Q}' has value of undefined.`);continue}let W=this[Q];if(W===void 0){S0(`Texture.setValues(): property '${Q}' does not exist.`);continue}if(W&&$&&(W.isVector2&&$.isVector2))W.copy($);else if(W&&$&&(W.isVector3&&$.isVector3))W.copy($);else if(W&&$&&(W.isMatrix3&&$.isMatrix3))W.copy($);else this[Q]=$}}toJSON(J){let Q=J===void 0||typeof J==="string";if(!Q&&J.textures[this.uuid]!==void 0)return J.textures[this.uuid];let $={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(J).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};if(Object.keys(this.userData).length>0)$.userData=this.userData;if(!Q)J.textures[this.uuid]=$;return $}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(J){if(this.mapping!==300)return J;if(J.applyMatrix3(this.matrix),J.x<0||J.x>1)switch(this.wrapS){case 1000:J.x=J.x-Math.floor(J.x);break;case 1001:J.x=J.x<0?0:1;break;case 1002:if(Math.abs(Math.floor(J.x)%2)===1)J.x=Math.ceil(J.x)-J.x;else J.x=J.x-Math.floor(J.x);break}if(J.y<0||J.y>1)switch(this.wrapT){case 1000:J.y=J.y-Math.floor(J.y);break;case 1001:J.y=J.y<0?0:1;break;case 1002:if(Math.abs(Math.floor(J.y)%2)===1)J.y=Math.ceil(J.y)-J.y;else J.y=J.y-Math.floor(J.y);break}if(this.flipY)J.y=1-J.y;return J}set needsUpdate(J){if(J===!0)this.version++,this.source.needsUpdate=!0}set needsPMREMUpdate(J){if(J===!0)this.pmremVersion++}}CJ.DEFAULT_IMAGE=null;CJ.DEFAULT_MAPPING=300;CJ.DEFAULT_ANISOTROPY=1;class EJ{static{this.prototype.isVector4=!0}constructor(J=0,Q=0,$=0,W=1){this.x=J,this.y=Q,this.z=$,this.w=W}get width(){return this.z}set width(J){this.z=J}get height(){return this.w}set height(J){this.w=J}set(J,Q,$,W){return this.x=J,this.y=Q,this.z=$,this.w=W,this}setScalar(J){return this.x=J,this.y=J,this.z=J,this.w=J,this}setX(J){return this.x=J,this}setY(J){return this.y=J,this}setZ(J){return this.z=J,this}setW(J){return this.w=J,this}setComponent(J,Q){switch(J){case 0:this.x=Q;break;case 1:this.y=Q;break;case 2:this.z=Q;break;case 3:this.w=Q;break;default:throw Error("THREE.Vector4: index is out of range: "+J)}return this}getComponent(J){switch(J){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error("THREE.Vector4: index is out of range: "+J)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(J){return this.x=J.x,this.y=J.y,this.z=J.z,this.w=J.w!==void 0?J.w:1,this}add(J){return this.x+=J.x,this.y+=J.y,this.z+=J.z,this.w+=J.w,this}addScalar(J){return this.x+=J,this.y+=J,this.z+=J,this.w+=J,this}addVectors(J,Q){return this.x=J.x+Q.x,this.y=J.y+Q.y,this.z=J.z+Q.z,this.w=J.w+Q.w,this}addScaledVector(J,Q){return this.x+=J.x*Q,this.y+=J.y*Q,this.z+=J.z*Q,this.w+=J.w*Q,this}sub(J){return this.x-=J.x,this.y-=J.y,this.z-=J.z,this.w-=J.w,this}subScalar(J){return this.x-=J,this.y-=J,this.z-=J,this.w-=J,this}subVectors(J,Q){return this.x=J.x-Q.x,this.y=J.y-Q.y,this.z=J.z-Q.z,this.w=J.w-Q.w,this}multiply(J){return this.x*=J.x,this.y*=J.y,this.z*=J.z,this.w*=J.w,this}multiplyScalar(J){return this.x*=J,this.y*=J,this.z*=J,this.w*=J,this}applyMatrix4(J){let Q=this.x,$=this.y,W=this.z,Z=this.w,K=J.elements;return this.x=K[0]*Q+K[4]*$+K[8]*W+K[12]*Z,this.y=K[1]*Q+K[5]*$+K[9]*W+K[13]*Z,this.z=K[2]*Q+K[6]*$+K[10]*W+K[14]*Z,this.w=K[3]*Q+K[7]*$+K[11]*W+K[15]*Z,this}divide(J){return this.x/=J.x,this.y/=J.y,this.z/=J.z,this.w/=J.w,this}divideScalar(J){return this.multiplyScalar(1/J)}setAxisAngleFromQuaternion(J){this.w=2*Math.acos(J.w);let Q=Math.sqrt(1-J.w*J.w);if(Q<0.0001)this.x=1,this.y=0,this.z=0;else this.x=J.x/Q,this.y=J.y/Q,this.z=J.z/Q;return this}setAxisAngleFromRotationMatrix(J){let Q,$,W,Z,K=0.01,H=0.1,Y=J.elements,X=Y[0],U=Y[4],q=Y[8],N=Y[1],G=Y[5],D=Y[9],k=Y[2],B=Y[6],E=Y[10];if(Math.abs(U-N)<0.01&&Math.abs(q-k)<0.01&&Math.abs(D-B)<0.01){if(Math.abs(U+N)<0.1&&Math.abs(q+k)<0.1&&Math.abs(D+B)<0.1&&Math.abs(X+G+E-3)<0.1)return this.set(1,0,0,0),this;Q=Math.PI;let I=(X+1)/2,A=(G+1)/2,z=(E+1)/2,_=(U+N)/4,T=(q+k)/4,O=(D+B)/4;if(I>A&&I>z)if(I<0.01)$=0,W=0.707106781,Z=0.707106781;else $=Math.sqrt(I),W=_/$,Z=T/$;else if(A>z)if(A<0.01)$=0.707106781,W=0,Z=0.707106781;else W=Math.sqrt(A),$=_/W,Z=O/W;else if(z<0.01)$=0.707106781,W=0.707106781,Z=0;else Z=Math.sqrt(z),$=T/Z,W=O/Z;return this.set($,W,Z,Q),this}let F=Math.sqrt((B-D)*(B-D)+(q-k)*(q-k)+(N-U)*(N-U));if(Math.abs(F)<0.001)F=1;return this.x=(B-D)/F,this.y=(q-k)/F,this.z=(N-U)/F,this.w=Math.acos((X+G+E-1)/2),this}setFromMatrixPosition(J){let Q=J.elements;return this.x=Q[12],this.y=Q[13],this.z=Q[14],this.w=Q[15],this}min(J){return this.x=Math.min(this.x,J.x),this.y=Math.min(this.y,J.y),this.z=Math.min(this.z,J.z),this.w=Math.min(this.w,J.w),this}max(J){return this.x=Math.max(this.x,J.x),this.y=Math.max(this.y,J.y),this.z=Math.max(this.z,J.z),this.w=Math.max(this.w,J.w),this}clamp(J,Q){return this.x=s0(this.x,J.x,Q.x),this.y=s0(this.y,J.y,Q.y),this.z=s0(this.z,J.z,Q.z),this.w=s0(this.w,J.w,Q.w),this}clampScalar(J,Q){return this.x=s0(this.x,J,Q),this.y=s0(this.y,J,Q),this.z=s0(this.z,J,Q),this.w=s0(this.w,J,Q),this}clampLength(J,Q){let $=this.length();return this.divideScalar($||1).multiplyScalar(s0($,J,Q))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(J){return this.x*J.x+this.y*J.y+this.z*J.z+this.w*J.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(J){return this.normalize().multiplyScalar(J)}lerp(J,Q){return this.x+=(J.x-this.x)*Q,this.y+=(J.y-this.y)*Q,this.z+=(J.z-this.z)*Q,this.w+=(J.w-this.w)*Q,this}lerpVectors(J,Q,$){return this.x=J.x+(Q.x-J.x)*$,this.y=J.y+(Q.y-J.y)*$,this.z=J.z+(Q.z-J.z)*$,this.w=J.w+(Q.w-J.w)*$,this}equals(J){return J.x===this.x&&J.y===this.y&&J.z===this.z&&J.w===this.w}fromArray(J,Q=0){return this.x=J[Q],this.y=J[Q+1],this.z=J[Q+2],this.w=J[Q+3],this}toArray(J=[],Q=0){return J[Q]=this.x,J[Q+1]=this.y,J[Q+2]=this.z,J[Q+3]=this.w,J}fromBufferAttribute(J,Q){return this.x=J.getX(Q),this.y=J.getY(Q),this.z=J.getZ(Q),this.w=J.getW(Q),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class IQ extends q9{constructor(J=1,Q=1,$={}){super();$=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:1006,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},$),this.isRenderTarget=!0,this.width=J,this.height=Q,this.depth=$.depth,this.scissor=new EJ(0,0,J,Q),this.scissorTest=!1,this.viewport=new EJ(0,0,J,Q),this.textures=[];let W=$.count;for(let Z=0;Z<W;Z++)this.textures[Z]=new CJ({width:J,height:Q,depth:$.depth}),this.textures[Z].isRenderTargetTexture=!0,this.textures[Z].renderTarget=this;this._setTextureOptions($),this.depthBuffer=$.depthBuffer,this.stencilBuffer=$.stencilBuffer,this.resolveColorBuffer=$.resolveColorBuffer,this.resolveDepthBuffer=$.resolveDepthBuffer,this.resolveStencilBuffer=$.resolveStencilBuffer,this.storeMultisampledColorBuffer=$.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=$.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=$.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=$.depthTexture,this.samples=$.samples,this.multiview=$.multiview,this.useArrayDepthTexture=$.useArrayDepthTexture}_setTextureOptions(J={}){let Q={minFilter:1006,generateMipmaps:!1,flipY:!1,internalFormat:null};if(J.mapping!==void 0)Q.mapping=J.mapping;if(J.wrapS!==void 0)Q.wrapS=J.wrapS;if(J.wrapT!==void 0)Q.wrapT=J.wrapT;if(J.wrapR!==void 0)Q.wrapR=J.wrapR;if(J.magFilter!==void 0)Q.magFilter=J.magFilter;if(J.minFilter!==void 0)Q.minFilter=J.minFilter;if(J.format!==void 0)Q.format=J.format;if(J.type!==void 0)Q.type=J.type;if(J.anisotropy!==void 0)Q.anisotropy=J.anisotropy;if(J.colorSpace!==void 0)Q.colorSpace=J.colorSpace;if(J.flipY!==void 0)Q.flipY=J.flipY;if(J.generateMipmaps!==void 0)Q.generateMipmaps=J.generateMipmaps;if(J.mipmapsAutoUpdate!==void 0)Q.mipmapsAutoUpdate=J.mipmapsAutoUpdate;if(J.internalFormat!==void 0)Q.internalFormat=J.internalFormat;for(let $=0;$<this.textures.length;$++)this.textures[$].setValues(Q)}get texture(){return this.textures[0]}set texture(J){this.textures[0]=J}set depthTexture(J){if(this._depthTexture!==null&&this._depthTexture.renderTarget===this)this._depthTexture.renderTarget=null;if(J!==null&&J.renderTarget===null)J.renderTarget=this;this._depthTexture=J}get depthTexture(){return this._depthTexture}setSize(J,Q,$=1){if(this.width!==J||this.height!==Q||this.depth!==$){this.width=J,this.height=Q,this.depth=$;for(let W=0,Z=this.textures.length;W<Z;W++)if(this.textures[W].image.width=J,this.textures[W].image.height=Q,this.textures[W].image.depth=$,this.textures[W].isData3DTexture!==!0)this.textures[W].isArrayTexture=this.textures[W].image.depth>1;this.dispose()}this.viewport.set(0,0,J,Q),this.scissor.set(0,0,J,Q)}clone(){return new this.constructor().copy(this)}copy(J){this.width=J.width,this.height=J.height,this.depth=J.depth,this.scissor.copy(J.scissor),this.scissorTest=J.scissorTest,this.viewport.copy(J.viewport),this.textures.length=0;for(let Q=0,$=J.textures.length;Q<$;Q++){this.textures[Q]=J.textures[Q].clone(),this.textures[Q].isRenderTargetTexture=!0,this.textures[Q].renderTarget=this;let W=Object.assign({},J.textures[Q].image);this.textures[Q].source=new j8(W)}if(this.depthBuffer=J.depthBuffer,this.stencilBuffer=J.stencilBuffer,this.resolveColorBuffer=J.resolveColorBuffer,this.resolveDepthBuffer=J.resolveDepthBuffer,this.resolveStencilBuffer=J.resolveStencilBuffer,this.storeMultisampledColorBuffer=J.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=J.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=J.storeMultisampledStencilBuffer,J.depthTexture!==null)if(J.depthTexture.renderTarget===J){let Q=J.depthTexture.clone();Q.renderTarget=null,this.depthTexture=Q}else this.depthTexture=J.depthTexture;else this.depthTexture=null;return this.samples=J.samples,this.multiview=J.multiview,this.useArrayDepthTexture=J.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class dJ extends IQ{constructor(J=1,Q=1,$={}){super(J,Q,$);this.isWebGLRenderTarget=!0}}class C7 extends CJ{constructor(J=null,Q=1,$=1,W=1){super(null);this.isDataArrayTexture=!0,this.image={data:J,width:Q,height:$,depth:W},this.magFilter=1003,this.minFilter=1003,this.wrapR=1001,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(J){return super.copy(J),this.wrapR=J.wrapR,this}addLayerUpdate(J){this.layerUpdates.add(J)}clearLayerUpdates(){this.layerUpdates.clear()}}class AQ extends CJ{constructor(J=null,Q=1,$=1,W=1){super(null);this.isData3DTexture=!0,this.image={data:J,width:Q,height:$,depth:W},this.magFilter=1003,this.minFilter=1003,this.wrapR=1001,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(J){return super.copy(J),this.wrapR=J.wrapR,this}}class UJ{static{this.prototype.isMatrix4=!0}constructor(J,Q,$,W,Z,K,H,Y,X,U,q,N,G,D,k,B){if(this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],J!==void 0)this.set(J,Q,$,W,Z,K,H,Y,X,U,q,N,G,D,k,B)}set(J,Q,$,W,Z,K,H,Y,X,U,q,N,G,D,k,B){let E=this.elements;return E[0]=J,E[4]=Q,E[8]=$,E[12]=W,E[1]=Z,E[5]=K,E[9]=H,E[13]=Y,E[2]=X,E[6]=U,E[10]=q,E[14]=N,E[3]=G,E[7]=D,E[11]=k,E[15]=B,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new UJ().fromArray(this.elements)}copy(J){let Q=this.elements,$=J.elements;return Q[0]=$[0],Q[1]=$[1],Q[2]=$[2],Q[3]=$[3],Q[4]=$[4],Q[5]=$[5],Q[6]=$[6],Q[7]=$[7],Q[8]=$[8],Q[9]=$[9],Q[10]=$[10],Q[11]=$[11],Q[12]=$[12],Q[13]=$[13],Q[14]=$[14],Q[15]=$[15],this}copyPosition(J){let Q=this.elements,$=J.elements;return Q[12]=$[12],Q[13]=$[13],Q[14]=$[14],this}setFromMatrix3(J){let Q=J.elements;return this.set(Q[0],Q[3],Q[6],0,Q[1],Q[4],Q[7],0,Q[2],Q[5],Q[8],0,0,0,0,1),this}extractBasis(J,Q,$){if(this.determinantAffine()===0)return J.set(1,0,0),Q.set(0,1,0),$.set(0,0,1),this;return J.setFromMatrixColumn(this,0),Q.setFromMatrixColumn(this,1),$.setFromMatrixColumn(this,2),this}makeBasis(J,Q,$){return this.set(J.x,Q.x,$.x,0,J.y,Q.y,$.y,0,J.z,Q.z,$.z,0,0,0,0,1),this}extractRotation(J){if(J.determinantAffine()===0)return this.identity();let Q=this.elements,$=J.elements,W=1/i9.setFromMatrixColumn(J,0).length(),Z=1/i9.setFromMatrixColumn(J,1).length(),K=1/i9.setFromMatrixColumn(J,2).length();return Q[0]=$[0]*W,Q[1]=$[1]*W,Q[2]=$[2]*W,Q[3]=0,Q[4]=$[4]*Z,Q[5]=$[5]*Z,Q[6]=$[6]*Z,Q[7]=0,Q[8]=$[8]*K,Q[9]=$[9]*K,Q[10]=$[10]*K,Q[11]=0,Q[12]=0,Q[13]=0,Q[14]=0,Q[15]=1,this}makeRotationFromEuler(J){let Q=this.elements,$=J.x,W=J.y,Z=J.z,K=Math.cos($),H=Math.sin($),Y=Math.cos(W),X=Math.sin(W),U=Math.cos(Z),q=Math.sin(Z);if(J.order==="XYZ"){let N=K*U,G=K*q,D=H*U,k=H*q;Q[0]=Y*U,Q[4]=-Y*q,Q[8]=X,Q[1]=G+D*X,Q[5]=N-k*X,Q[9]=-H*Y,Q[2]=k-N*X,Q[6]=D+G*X,Q[10]=K*Y}else if(J.order==="YXZ"){let N=Y*U,G=Y*q,D=X*U,k=X*q;Q[0]=N+k*H,Q[4]=D*H-G,Q[8]=K*X,Q[1]=K*q,Q[5]=K*U,Q[9]=-H,Q[2]=G*H-D,Q[6]=k+N*H,Q[10]=K*Y}else if(J.order==="ZXY"){let N=Y*U,G=Y*q,D=X*U,k=X*q;Q[0]=N-k*H,Q[4]=-K*q,Q[8]=D+G*H,Q[1]=G+D*H,Q[5]=K*U,Q[9]=k-N*H,Q[2]=-K*X,Q[6]=H,Q[10]=K*Y}else if(J.order==="ZYX"){let N=K*U,G=K*q,D=H*U,k=H*q;Q[0]=Y*U,Q[4]=D*X-G,Q[8]=N*X+k,Q[1]=Y*q,Q[5]=k*X+N,Q[9]=G*X-D,Q[2]=-X,Q[6]=H*Y,Q[10]=K*Y}else if(J.order==="YZX"){let N=K*Y,G=K*X,D=H*Y,k=H*X;Q[0]=Y*U,Q[4]=k-N*q,Q[8]=D*q+G,Q[1]=q,Q[5]=K*U,Q[9]=-H*U,Q[2]=-X*U,Q[6]=G*q+D,Q[10]=N-k*q}else if(J.order==="XZY"){let N=K*Y,G=K*X,D=H*Y,k=H*X;Q[0]=Y*U,Q[4]=-q,Q[8]=X*U,Q[1]=N*q+k,Q[5]=K*U,Q[9]=G*q-D,Q[2]=D*q-G,Q[6]=H*U,Q[10]=k*q+N}return Q[3]=0,Q[7]=0,Q[11]=0,Q[12]=0,Q[13]=0,Q[14]=0,Q[15]=1,this}makeRotationFromQuaternion(J){return this.compose(tZ,J,eZ)}lookAt(J,Q,$){let W=this.elements;if(fJ.subVectors(J,Q),fJ.lengthSq()===0)fJ.z=1;if(fJ.normalize(),M9.crossVectors($,fJ),M9.lengthSq()===0){if(Math.abs($.z)===1)fJ.x+=0.0001;else fJ.z+=0.0001;fJ.normalize(),M9.crossVectors($,fJ)}return M9.normalize(),c8.crossVectors(fJ,M9),W[0]=M9.x,W[4]=c8.x,W[8]=fJ.x,W[1]=M9.y,W[5]=c8.y,W[9]=fJ.y,W[2]=M9.z,W[6]=c8.z,W[10]=fJ.z,this}multiply(J){return this.multiplyMatrices(this,J)}premultiply(J){return this.multiplyMatrices(J,this)}multiplyMatrices(J,Q){let $=J.elements,W=Q.elements,Z=this.elements,K=$[0],H=$[4],Y=$[8],X=$[12],U=$[1],q=$[5],N=$[9],G=$[13],D=$[2],k=$[6],B=$[10],E=$[14],F=$[3],I=$[7],A=$[11],z=$[15],_=W[0],T=W[4],O=W[8],L=W[12],y=W[1],l=W[5],j=W[9],p=W[13],t=W[2],P=W[6],n=W[10],o=W[14],h=W[3],Z0=W[7],d=W[11],a=W[15];return Z[0]=K*_+H*y+Y*t+X*h,Z[4]=K*T+H*l+Y*P+X*Z0,Z[8]=K*O+H*j+Y*n+X*d,Z[12]=K*L+H*p+Y*o+X*a,Z[1]=U*_+q*y+N*t+G*h,Z[5]=U*T+q*l+N*P+G*Z0,Z[9]=U*O+q*j+N*n+G*d,Z[13]=U*L+q*p+N*o+G*a,Z[2]=D*_+k*y+B*t+E*h,Z[6]=D*T+k*l+B*P+E*Z0,Z[10]=D*O+k*j+B*n+E*d,Z[14]=D*L+k*p+B*o+E*a,Z[3]=F*_+I*y+A*t+z*h,Z[7]=F*T+I*l+A*P+z*Z0,Z[11]=F*O+I*j+A*n+z*d,Z[15]=F*L+I*p+A*o+z*a,this}multiplyScalar(J){let Q=this.elements;return Q[0]*=J,Q[4]*=J,Q[8]*=J,Q[12]*=J,Q[1]*=J,Q[5]*=J,Q[9]*=J,Q[13]*=J,Q[2]*=J,Q[6]*=J,Q[10]*=J,Q[14]*=J,Q[3]*=J,Q[7]*=J,Q[11]*=J,Q[15]*=J,this}determinant(){let J=this.elements,Q=J[0],$=J[4],W=J[8],Z=J[12],K=J[1],H=J[5],Y=J[9],X=J[13],U=J[2],q=J[6],N=J[10],G=J[14],D=J[3],k=J[7],B=J[11],E=J[15],F=Y*G-X*N,I=H*G-X*q,A=H*N-Y*q,z=K*G-X*U,_=K*N-Y*U,T=K*q-H*U;return Q*(k*F-B*I+E*A)-$*(D*F-B*z+E*_)+W*(D*I-k*z+E*T)-Z*(D*A-k*_+B*T)}determinantAffine(){let J=this.elements,Q=J[0],$=J[4],W=J[8],Z=J[1],K=J[5],H=J[9],Y=J[2],X=J[6],U=J[10];return Q*(K*U-H*X)-$*(Z*U-H*Y)+W*(Z*X-K*Y)}transpose(){let J=this.elements,Q;return Q=J[1],J[1]=J[4],J[4]=Q,Q=J[2],J[2]=J[8],J[8]=Q,Q=J[6],J[6]=J[9],J[9]=Q,Q=J[3],J[3]=J[12],J[12]=Q,Q=J[7],J[7]=J[13],J[13]=Q,Q=J[11],J[11]=J[14],J[14]=Q,this}setPosition(J,Q,$){let W=this.elements;if(J.isVector3)W[12]=J.x,W[13]=J.y,W[14]=J.z;else W[12]=J,W[13]=Q,W[14]=$;return this}invert(){let J=this.elements,Q=J[0],$=J[1],W=J[2],Z=J[3],K=J[4],H=J[5],Y=J[6],X=J[7],U=J[8],q=J[9],N=J[10],G=J[11],D=J[12],k=J[13],B=J[14],E=J[15],F=Q*H-$*K,I=Q*Y-W*K,A=Q*X-Z*K,z=$*Y-W*H,_=$*X-Z*H,T=W*X-Z*Y,O=U*k-q*D,L=U*B-N*D,y=U*E-G*D,l=q*B-N*k,j=q*E-G*k,p=N*E-G*B,t=F*p-I*j+A*l+z*y-_*L+T*O;if(t===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let P=1/t;return J[0]=(H*p-Y*j+X*l)*P,J[1]=(W*j-$*p-Z*l)*P,J[2]=(k*T-B*_+E*z)*P,J[3]=(N*_-q*T-G*z)*P,J[4]=(Y*y-K*p-X*L)*P,J[5]=(Q*p-W*y+Z*L)*P,J[6]=(B*A-D*T-E*I)*P,J[7]=(U*T-N*A+G*I)*P,J[8]=(K*j-H*y+X*O)*P,J[9]=($*y-Q*j-Z*O)*P,J[10]=(D*_-k*A+E*F)*P,J[11]=(q*A-U*_-G*F)*P,J[12]=(H*L-K*l-Y*O)*P,J[13]=(Q*l-$*L+W*O)*P,J[14]=(k*I-D*z-B*F)*P,J[15]=(U*z-q*I+N*F)*P,this}scale(J){let Q=this.elements,$=J.x,W=J.y,Z=J.z;return Q[0]*=$,Q[4]*=W,Q[8]*=Z,Q[1]*=$,Q[5]*=W,Q[9]*=Z,Q[2]*=$,Q[6]*=W,Q[10]*=Z,Q[3]*=$,Q[7]*=W,Q[11]*=Z,this}getMaxScaleOnAxis(){let J=this.elements,Q=J[0]*J[0]+J[1]*J[1]+J[2]*J[2],$=J[4]*J[4]+J[5]*J[5]+J[6]*J[6],W=J[8]*J[8]+J[9]*J[9]+J[10]*J[10];return Math.sqrt(Math.max(Q,$,W))}makeTranslation(J,Q,$){if(J.isVector3)this.set(1,0,0,J.x,0,1,0,J.y,0,0,1,J.z,0,0,0,1);else this.set(1,0,0,J,0,1,0,Q,0,0,1,$,0,0,0,1);return this}makeRotationX(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(1,0,0,0,0,Q,-$,0,0,$,Q,0,0,0,0,1),this}makeRotationY(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,0,$,0,0,1,0,0,-$,0,Q,0,0,0,0,1),this}makeRotationZ(J){let Q=Math.cos(J),$=Math.sin(J);return this.set(Q,-$,0,0,$,Q,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(J,Q){let $=Math.cos(Q),W=Math.sin(Q),Z=1-$,K=J.x,H=J.y,Y=J.z,X=Z*K,U=Z*H;return this.set(X*K+$,X*H-W*Y,X*Y+W*H,0,X*H+W*Y,U*H+$,U*Y-W*K,0,X*Y-W*H,U*Y+W*K,Z*Y*Y+$,0,0,0,0,1),this}makeScale(J,Q,$){return this.set(J,0,0,0,0,Q,0,0,0,0,$,0,0,0,0,1),this}makeShear(J,Q,$,W,Z,K){return this.set(1,$,Z,0,J,1,K,0,Q,W,1,0,0,0,0,1),this}compose(J,Q,$){let W=this.elements,Z=Q._x,K=Q._y,H=Q._z,Y=Q._w,X=Z+Z,U=K+K,q=H+H,N=Z*X,G=Z*U,D=Z*q,k=K*U,B=K*q,E=H*q,F=Y*X,I=Y*U,A=Y*q,z=$.x,_=$.y,T=$.z;return W[0]=(1-(k+E))*z,W[1]=(G+A)*z,W[2]=(D-I)*z,W[3]=0,W[4]=(G-A)*_,W[5]=(1-(N+E))*_,W[6]=(B+F)*_,W[7]=0,W[8]=(D+I)*T,W[9]=(B-F)*T,W[10]=(1-(N+k))*T,W[11]=0,W[12]=J.x,W[13]=J.y,W[14]=J.z,W[15]=1,this}decompose(J,Q,$){let W=this.elements;J.x=W[12],J.y=W[13],J.z=W[14];let Z=this.determinantAffine();if(Z===0)return $.set(1,1,1),Q.identity(),this;let K=i9.set(W[0],W[1],W[2]).length(),H=i9.set(W[4],W[5],W[6]).length(),Y=i9.set(W[8],W[9],W[10]).length();if(Z<0)K=-K;nJ.copy(this);let X=1/K,U=1/H,q=1/Y;return nJ.elements[0]*=X,nJ.elements[1]*=X,nJ.elements[2]*=X,nJ.elements[4]*=U,nJ.elements[5]*=U,nJ.elements[6]*=U,nJ.elements[8]*=q,nJ.elements[9]*=q,nJ.elements[10]*=q,Q.setFromRotationMatrix(nJ),$.x=K,$.y=H,$.z=Y,this}makePerspective(J,Q,$,W,Z,K,H=2000,Y=!1){let X=this.elements,U=2*Z/(Q-J),q=2*Z/($-W),N=(Q+J)/(Q-J),G=($+W)/($-W),D,k;if(Y)D=Z/(K-Z),k=K*Z/(K-Z);else if(H===2000)D=-(K+Z)/(K-Z),k=-2*K*Z/(K-Z);else if(H===2001)D=-K/(K-Z),k=-K*Z/(K-Z);else throw Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+H);return X[0]=U,X[4]=0,X[8]=N,X[12]=0,X[1]=0,X[5]=q,X[9]=G,X[13]=0,X[2]=0,X[6]=0,X[10]=D,X[14]=k,X[3]=0,X[7]=0,X[11]=-1,X[15]=0,this}makeOrthographic(J,Q,$,W,Z,K,H=2000,Y=!1){let X=this.elements,U=2/(Q-J),q=2/($-W),N=-(Q+J)/(Q-J),G=-($+W)/($-W),D,k;if(Y)D=1/(K-Z),k=K/(K-Z);else if(H===2000)D=-2/(K-Z),k=-(K+Z)/(K-Z);else if(H===2001)D=-1/(K-Z),k=-Z/(K-Z);else throw Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+H);return X[0]=U,X[4]=0,X[8]=0,X[12]=N,X[1]=0,X[5]=q,X[9]=0,X[13]=G,X[2]=0,X[6]=0,X[10]=D,X[14]=k,X[3]=0,X[7]=0,X[11]=0,X[15]=1,this}equals(J){let Q=this.elements,$=J.elements;for(let W=0;W<16;W++)if(Q[W]!==$[W])return!1;return!0}fromArray(J,Q=0){for(let $=0;$<16;$++)this.elements[$]=J[$+Q];return this}toArray(J=[],Q=0){let $=this.elements;return J[Q]=$[0],J[Q+1]=$[1],J[Q+2]=$[2],J[Q+3]=$[3],J[Q+4]=$[4],J[Q+5]=$[5],J[Q+6]=$[6],J[Q+7]=$[7],J[Q+8]=$[8],J[Q+9]=$[9],J[Q+10]=$[10],J[Q+11]=$[11],J[Q+12]=$[12],J[Q+13]=$[13],J[Q+14]=$[14],J[Q+15]=$[15],J}}var i9=new x,nJ=new UJ,tZ=new x(0,0,0),eZ=new x(1,1,1),M9=new x,c8=new x,fJ=new x,q$=new UJ,F$=new F9;class z9{constructor(J=0,Q=0,$=0,W=z9.DEFAULT_ORDER){this.isEuler=!0,this._x=J,this._y=Q,this._z=$,this._order=W}get x(){return this._x}set x(J){this._x=J,this._onChangeCallback()}get y(){return this._y}set y(J){this._y=J,this._onChangeCallback()}get z(){return this._z}set z(J){this._z=J,this._onChangeCallback()}get order(){return this._order}set order(J){this._order=J,this._onChangeCallback()}set(J,Q,$,W=this._order){return this._x=J,this._y=Q,this._z=$,this._order=W,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(J){return this._x=J._x,this._y=J._y,this._z=J._z,this._order=J._order,this._onChangeCallback(),this}setFromRotationMatrix(J,Q=this._order,$=!0){let W=J.elements,Z=W[0],K=W[4],H=W[8],Y=W[1],X=W[5],U=W[9],q=W[2],N=W[6],G=W[10];switch(Q){case"XYZ":if(this._y=Math.asin(s0(H,-1,1)),Math.abs(H)<0.9999999)this._x=Math.atan2(-U,G),this._z=Math.atan2(-K,Z);else this._x=Math.atan2(N,X),this._z=0;break;case"YXZ":if(this._x=Math.asin(-s0(U,-1,1)),Math.abs(U)<0.9999999)this._y=Math.atan2(H,G),this._z=Math.atan2(Y,X);else this._y=Math.atan2(-q,Z),this._z=0;break;case"ZXY":if(this._x=Math.asin(s0(N,-1,1)),Math.abs(N)<0.9999999)this._y=Math.atan2(-q,G),this._z=Math.atan2(-K,X);else this._y=0,this._z=Math.atan2(Y,Z);break;case"ZYX":if(this._y=Math.asin(-s0(q,-1,1)),Math.abs(q)<0.9999999)this._x=Math.atan2(N,G),this._z=Math.atan2(Y,Z);else this._x=0,this._z=Math.atan2(-K,X);break;case"YZX":if(this._z=Math.asin(s0(Y,-1,1)),Math.abs(Y)<0.9999999)this._x=Math.atan2(-U,X),this._y=Math.atan2(-q,Z);else this._x=0,this._y=Math.atan2(H,G);break;case"XZY":if(this._z=Math.asin(-s0(K,-1,1)),Math.abs(K)<0.9999999)this._x=Math.atan2(N,X),this._y=Math.atan2(H,Z);else this._x=Math.atan2(-U,G),this._y=0;break;default:S0("Euler: .setFromRotationMatrix() encountered an unknown order: "+Q)}if(this._order=Q,$===!0)this._onChangeCallback();return this}setFromQuaternion(J,Q,$){return q$.makeRotationFromQuaternion(J),this.setFromRotationMatrix(q$,Q,$)}setFromVector3(J,Q=this._order){return this.set(J.x,J.y,J.z,Q)}reorder(J){return F$.setFromEuler(this),this.setFromQuaternion(F$,J)}equals(J){return J._x===this._x&&J._y===this._y&&J._z===this._z&&J._order===this._order}fromArray(J){if(this._x=J[0],this._y=J[1],this._z=J[2],J[3]!==void 0)this._order=J[3];return this._onChangeCallback(),this}toArray(J=[],Q=0){return J[Q]=this._x,J[Q+1]=this._y,J[Q+2]=this._z,J[Q+3]=this._order,J}_onChange(J){return this._onChangeCallback=J,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}z9.DEFAULT_ORDER="XYZ";class w7{constructor(){this.mask=1}set(J){this.mask=(1<<J|0)>>>0}enable(J){this.mask|=1<<J|0}enableAll(){this.mask=-1}toggle(J){this.mask^=1<<J|0}disable(J){this.mask&=~(1<<J|0)}disableAll(){this.mask=0}test(J){return(this.mask&J.mask)!==0}isEnabled(J){return(this.mask&(1<<J|0))!==0}}var JK=0,D$=new x,o9=new F9,K9=new UJ,n8=new x,k8=new x,QK=new x,$K=new F9,O$=new x(1,0,0),R$=new x(0,1,0),M$=new x(0,0,1),k$={type:"added"},WK={type:"removed"},a9={type:"childadded",child:null},$6={type:"childremoved",child:null};class wJ extends q9{constructor(){super();this.isObject3D=!0,Object.defineProperty(this,"id",{value:JK++}),this.uuid=S8(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=wJ.DEFAULT_UP.clone();let J=new x,Q=new z9,$=new F9,W=new x(1,1,1);function Z(){$.setFromEuler(Q,!1)}function K(){Q.setFromQuaternion($,void 0,!1)}Q._onChange(Z),$._onChange(K),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:J},rotation:{configurable:!0,enumerable:!0,value:Q},quaternion:{configurable:!0,enumerable:!0,value:$},scale:{configurable:!0,enumerable:!0,value:W},modelViewMatrix:{value:new UJ},normalMatrix:{value:new b0}}),this.matrix=new UJ,this.matrixWorld=new UJ,this.matrixAutoUpdate=wJ.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=wJ.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new w7,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(J){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrix.premultiply(J),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null)this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(J){return this.quaternion.premultiply(J),this}setRotationFromAxisAngle(J,Q){this.quaternion.setFromAxisAngle(J,Q)}setRotationFromEuler(J){this.quaternion.setFromEuler(J,!0)}setRotationFromMatrix(J){this.quaternion.setFromRotationMatrix(J)}setRotationFromQuaternion(J){this.quaternion.copy(J)}rotateOnAxis(J,Q){return o9.setFromAxisAngle(J,Q),this.quaternion.multiply(o9),this}rotateOnWorldAxis(J,Q){return o9.setFromAxisAngle(J,Q),this.quaternion.premultiply(o9),this}rotateX(J){return this.rotateOnAxis(O$,J)}rotateY(J){return this.rotateOnAxis(R$,J)}rotateZ(J){return this.rotateOnAxis(M$,J)}translateOnAxis(J,Q){return D$.copy(J).applyQuaternion(this.quaternion),this.position.add(D$.multiplyScalar(Q)),this}translateX(J){return this.translateOnAxis(O$,J)}translateY(J){return this.translateOnAxis(R$,J)}translateZ(J){return this.translateOnAxis(M$,J)}localToWorld(J){return this.updateWorldMatrix(!0,!1),J.applyMatrix4(this.matrixWorld)}worldToLocal(J){return this.updateWorldMatrix(!0,!1),J.applyMatrix4(K9.copy(this.matrixWorld).invert())}lookAt(J,Q,$){if(J.isVector3)n8.copy(J);else n8.set(J,Q,$);let W=this.parent;if(this.updateWorldMatrix(!0,!1),k8.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight)K9.lookAt(k8,n8,this.up);else K9.lookAt(n8,k8,this.up);if(this.quaternion.setFromRotationMatrix(K9),W)K9.extractRotation(W.matrixWorld),o9.setFromRotationMatrix(K9),this.quaternion.premultiply(o9.invert())}add(J){if(arguments.length>1){for(let Q=0;Q<arguments.length;Q++)this.add(arguments[Q]);return this}if(J===this)return v0("Object3D.add: object can't be added as a child of itself.",J),this;if(J&&J.isObject3D)J.removeFromParent(),J.parent=this,this.children.push(J),J.dispatchEvent(k$),a9.child=J,this.dispatchEvent(a9),a9.child=null;else v0("Object3D.add: object not an instance of THREE.Object3D.",J);return this}remove(J){if(arguments.length>1){for(let $=0;$<arguments.length;$++)this.remove(arguments[$]);return this}let Q=this.children.indexOf(J);if(Q!==-1)J.parent=null,this.children.splice(Q,1),J.dispatchEvent(WK),$6.child=J,this.dispatchEvent($6),$6.child=null;return this}removeFromParent(){let J=this.parent;if(J!==null)J.remove(this);return this}clear(){return this.remove(...this.children)}attach(J){if(this.updateWorldMatrix(!0,!1),K9.copy(this.matrixWorld).invert(),J.parent!==null)J.parent.updateWorldMatrix(!0,!1),K9.multiply(J.parent.matrixWorld);return J.applyMatrix4(K9),J.removeFromParent(),J.parent=this,this.children.push(J),J.updateWorldMatrix(!1,!0),J.dispatchEvent(k$),a9.child=J,this.dispatchEvent(a9),a9.child=null,this}getObjectById(J){return this.getObjectByProperty("id",J)}getObjectByName(J){return this.getObjectByProperty("name",J)}getObjectByProperty(J,Q){if(this[J]===Q)return this;for(let $=0,W=this.children.length;$<W;$++){let K=this.children[$].getObjectByProperty(J,Q);if(K!==void 0)return K}return}getObjectsByProperty(J,Q,$=[]){if(this[J]===Q)$.push(this);let W=this.children;for(let Z=0,K=W.length;Z<K;Z++)W[Z].getObjectsByProperty(J,Q,$);return $}getWorldPosition(J){return this.updateWorldMatrix(!0,!1),J.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(J){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(k8,J,QK),J}getWorldScale(J){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(k8,$K,J),J}getWorldDirection(J){this.updateWorldMatrix(!0,!1);let Q=this.matrixWorld.elements;return J.set(Q[8],Q[9],Q[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(J){J(this);let Q=this.children;for(let $=0,W=Q.length;$<W;$++)Q[$].traverse(J)}traverseVisible(J){if(this.visible===!1)return;J(this);let Q=this.children;for(let $=0,W=Q.length;$<W;$++)Q[$].traverseVisible(J)}traverseAncestors(J){let Q=this.parent;if(Q!==null)J(Q),Q.traverseAncestors(J)}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let J=this.pivot;if(J!==null){let{x:Q,y:$,z:W}=J,Z=this.matrix.elements;Z[12]+=Q-Z[0]*Q-Z[4]*$-Z[8]*W,Z[13]+=$-Z[1]*Q-Z[5]*$-Z[9]*W,Z[14]+=W-Z[2]*Q-Z[6]*$-Z[10]*W}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(J){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||J){if(this.matrixWorldAutoUpdate===!0)if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);this.matrixWorldNeedsUpdate=!1,J=!0}let Q=this.children;for(let $=0,W=Q.length;$<W;$++)Q[$].updateMatrixWorld(J)}updateWorldMatrix(J,Q,$=!1){let W=this.parent;if(J===!0&&W!==null)W.updateWorldMatrix(!0,!1);if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||$){if(this.matrixWorldAutoUpdate===!0)if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);this.matrixWorldNeedsUpdate=!1,$=!0}if(Q===!0){let Z=this.children;for(let K=0,H=Z.length;K<H;K++)Z[K].updateWorldMatrix(!1,!0,$)}}toJSON(J){let Q=J===void 0||typeof J==="string",$={};if(Q)J={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},$.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"};let W={};if(W.uuid=this.uuid,W.type=this.type,W.name=this.name,W.castShadow=this.castShadow,W.receiveShadow=this.receiveShadow,W.visible=this.visible,W.frustumCulled=this.frustumCulled,W.renderOrder=this.renderOrder,W.static=this.static,W.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0)W.userData=this.userData;if(W.layers=this.layers.mask,W.matrix=this.matrix.toArray(),W.up=this.up.toArray(),this.pivot!==null)W.pivot=this.pivot.toArray();if(this.morphTargetDictionary!==void 0)W.morphTargetDictionary=Object.assign({},this.morphTargetDictionary);if(this.morphTargetInfluences!==void 0)W.morphTargetInfluences=this.morphTargetInfluences.slice();if(this.isInstancedMesh){if(W.type="InstancedMesh",W.count=this.count,W.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null)W.instanceColor=this.instanceColor.toJSON()}if(this.isBatchedMesh){if(W.type="BatchedMesh",W.perObjectFrustumCulled=this.perObjectFrustumCulled,W.sortObjects=this.sortObjects,W.drawRanges=this._drawRanges,W.reservedRanges=this._reservedRanges,W.geometryInfo=this._geometryInfo.map((H)=>({...H,boundingBox:H.boundingBox?H.boundingBox.toJSON():void 0,boundingSphere:H.boundingSphere?H.boundingSphere.toJSON():void 0})),W.instanceInfo=this._instanceInfo.map((H)=>({...H})),W.availableInstanceIds=this._availableInstanceIds.slice(),W.availableGeometryIds=this._availableGeometryIds.slice(),W.nextIndexStart=this._nextIndexStart,W.nextVertexStart=this._nextVertexStart,W.geometryCount=this._geometryCount,W.maxInstanceCount=this._maxInstanceCount,W.maxVertexCount=this._maxVertexCount,W.maxIndexCount=this._maxIndexCount,W.geometryInitialized=this._geometryInitialized,W.matricesTexture=this._matricesTexture.toJSON(J),W.indirectTexture=this._indirectTexture.toJSON(J),this._colorsTexture!==null)W.colorsTexture=this._colorsTexture.toJSON(J);if(this.boundingSphere!==null)W.boundingSphere=this.boundingSphere.toJSON();if(this.boundingBox!==null)W.boundingBox=this.boundingBox.toJSON()}function Z(H,Y){if(H[Y.uuid]===void 0)H[Y.uuid]=Y.toJSON(J);return Y.uuid}if(this.isScene){if(this.background){if(this.background.isColor)W.background=this.background.toJSON();else if(this.background.isTexture)W.background=this.background.toJSON(J).uuid}if(this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0)W.environment=this.environment.toJSON(J).uuid}else if(this.isMesh||this.isLine||this.isPoints){W.geometry=Z(J.geometries,this.geometry);let H=this.geometry.parameters;if(H!==void 0&&H.shapes!==void 0){let Y=H.shapes;if(Array.isArray(Y))for(let X=0,U=Y.length;X<U;X++){let q=Y[X];Z(J.shapes,q)}else Z(J.shapes,Y)}}if(this.isSkinnedMesh){if(W.bindMode=this.bindMode,W.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0)Z(J.skeletons,this.skeleton),W.skeleton=this.skeleton.uuid}if(this.material!==void 0)if(Array.isArray(this.material)){let H=[];for(let Y=0,X=this.material.length;Y<X;Y++)H.push(Z(J.materials,this.material[Y]));W.material=H}else W.material=Z(J.materials,this.material);if(this.children.length>0){W.children=[];for(let H=0;H<this.children.length;H++)W.children.push(this.children[H].toJSON(J).object)}if(this.animations.length>0){W.animations=[];for(let H=0;H<this.animations.length;H++){let Y=this.animations[H];W.animations.push(Z(J.animations,Y))}}if(Q){let H=K(J.geometries),Y=K(J.materials),X=K(J.textures),U=K(J.images),q=K(J.shapes),N=K(J.skeletons),G=K(J.animations),D=K(J.nodes);if(H.length>0)$.geometries=H;if(Y.length>0)$.materials=Y;if(X.length>0)$.textures=X;if(U.length>0)$.images=U;if(q.length>0)$.shapes=q;if(N.length>0)$.skeletons=N;if(G.length>0)$.animations=G;if(D.length>0)$.nodes=D}return $.object=W,$;function K(H){let Y=[];for(let X in H){let U=H[X];delete U.metadata,Y.push(U)}return Y}}clone(J){return new this.constructor().copy(this,J)}copy(J,Q=!0){if(this.name=J.name,this.up.copy(J.up),this.position.copy(J.position),this.rotation.order=J.rotation.order,this.quaternion.copy(J.quaternion),this.scale.copy(J.scale),this.pivot=J.pivot!==null?J.pivot.clone():null,this.matrix.copy(J.matrix),this.matrixWorld.copy(J.matrixWorld),this.matrixAutoUpdate=J.matrixAutoUpdate,this.matrixWorldAutoUpdate=J.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=J.matrixWorldNeedsUpdate,this.layers.mask=J.layers.mask,this.visible=J.visible,this.castShadow=J.castShadow,this.receiveShadow=J.receiveShadow,this.frustumCulled=J.frustumCulled,this.renderOrder=J.renderOrder,this.static=J.static,this.animations=J.animations.slice(),this.userData=JSON.parse(JSON.stringify(J.userData)),Q===!0)for(let $=0;$<J.children.length;$++){let W=J.children[$];this.add(W.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}}wJ.DEFAULT_UP=new x(0,1,0);wJ.DEFAULT_MATRIX_AUTO_UPDATE=!0;wJ.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class H8 extends wJ{constructor(){super();this.isGroup=!0,this.type="Group"}}var ZK={type:"move"};class y8{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){if(this._hand===null)this._hand=new H8,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1};return this._hand}getTargetRaySpace(){if(this._targetRay===null)this._targetRay=new H8,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new x,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new x;return this._targetRay}getGripSpace(){if(this._grip===null)this._grip=new H8,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new x,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new x,this._grip.eventsEnabled=!1;return this._grip}dispatchEvent(J){if(this._targetRay!==null)this._targetRay.dispatchEvent(J);if(this._grip!==null)this._grip.dispatchEvent(J);if(this._hand!==null)this._hand.dispatchEvent(J);return this}connect(J){if(J&&J.hand){let Q=this._hand;if(Q)for(let $ of J.hand.values())this._getHandJoint(Q,$)}return this.dispatchEvent({type:"connected",data:J}),this}disconnect(J){if(this.dispatchEvent({type:"disconnected",data:J}),this._targetRay!==null)this._targetRay.visible=!1;if(this._grip!==null)this._grip.visible=!1;if(this._hand!==null)this._hand.visible=!1;return this}update(J,Q,$){let W=null,Z=null,K=null,H=this._targetRay,Y=this._grip,X=this._hand;if(J&&Q.session.visibilityState!=="visible-blurred"){if(X&&J.hand){K=!0;for(let k of J.hand.values()){let B=Q.getJointPose(k,$),E=this._getHandJoint(X,k);if(B!==null)E.matrix.fromArray(B.transform.matrix),E.matrix.decompose(E.position,E.quaternion,E.scale),E.matrixWorldNeedsUpdate=!0,E.jointRadius=B.radius;E.visible=B!==null}let U=X.joints["index-finger-tip"],q=X.joints["thumb-tip"],N=U.position.distanceTo(q.position),G=0.02,D=0.005;if(X.inputState.pinching&&N>G+D)X.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:J.handedness,target:this});else if(!X.inputState.pinching&&N<=G-D)X.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:J.handedness,target:this})}else if(Y!==null&&J.gripSpace){if(Z=Q.getPose(J.gripSpace,$),Z!==null){if(Y.matrix.fromArray(Z.transform.matrix),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldNeedsUpdate=!0,Z.linearVelocity)Y.hasLinearVelocity=!0,Y.linearVelocity.copy(Z.linearVelocity);else Y.hasLinearVelocity=!1;if(Z.angularVelocity)Y.hasAngularVelocity=!0,Y.angularVelocity.copy(Z.angularVelocity);else Y.hasAngularVelocity=!1;if(Y.eventsEnabled)Y.dispatchEvent({type:"gripUpdated",data:J,target:this})}}if(H!==null){if(W=Q.getPose(J.targetRaySpace,$),W===null&&Z!==null)W=Z;if(W!==null){if(H.matrix.fromArray(W.transform.matrix),H.matrix.decompose(H.position,H.quaternion,H.scale),H.matrixWorldNeedsUpdate=!0,W.linearVelocity)H.hasLinearVelocity=!0,H.linearVelocity.copy(W.linearVelocity);else H.hasLinearVelocity=!1;if(W.angularVelocity)H.hasAngularVelocity=!0,H.angularVelocity.copy(W.angularVelocity);else H.hasAngularVelocity=!1;this.dispatchEvent(ZK)}}}if(H!==null)H.visible=W!==null;if(Y!==null)Y.visible=Z!==null;if(X!==null)X.visible=K!==null;return this}_getHandJoint(J,Q){if(J.joints[Q.jointName]===void 0){let $=new H8;$.matrixAutoUpdate=!1,$.visible=!1,J.joints[Q.jointName]=$,J.add($)}return J.joints[Q.jointName]}}var xW={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},k9={h:0,s:0,l:0},s8={h:0,s:0,l:0};function W6(J,Q,$){if($<0)$+=1;if($>1)$-=1;if($<0.16666666666666666)return J+(Q-J)*6*$;if($<0.5)return Q;if($<0.6666666666666666)return J+(Q-J)*6*(0.6666666666666666-$);return J}class d0{constructor(J,Q,$){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(J,Q,$)}set(J,Q,$){if(Q===void 0&&$===void 0){let W=J;if(W&&W.isColor)this.copy(W);else if(typeof W==="number")this.setHex(W);else if(typeof W==="string")this.setStyle(W)}else this.setRGB(J,Q,$);return this}setScalar(J){return this.r=J,this.g=J,this.b=J,this}setHex(J,Q="srgb"){return J=Math.floor(J),this.r=(J>>16&255)/255,this.g=(J>>8&255)/255,this.b=(J&255)/255,n0.colorSpaceToWorking(this,Q),this}setRGB(J,Q,$,W=n0.workingColorSpace){return this.r=J,this.g=Q,this.b=$,n0.colorSpaceToWorking(this,W),this}setHSL(J,Q,$,W=n0.workingColorSpace){if(J=nZ(J,1),Q=s0(Q,0,1),$=s0($,0,1),Q===0)this.r=this.g=this.b=$;else{let Z=$<=0.5?$*(1+Q):$+Q-$*Q,K=2*$-Z;this.r=W6(K,Z,J+0.3333333333333333),this.g=W6(K,Z,J),this.b=W6(K,Z,J-0.3333333333333333)}return n0.colorSpaceToWorking(this,W),this}setStyle(J,Q="srgb"){function $(Z){if(Z===void 0)return;if(parseFloat(Z)<1)S0("Color: Alpha component of "+J+" will be ignored.")}let W;if(W=/^(\w+)\(([^\)]*)\)/.exec(J)){let Z,K=W[1],H=W[2];switch(K){case"rgb":case"rgba":if(Z=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(Z[4]),this.setRGB(Math.min(255,parseInt(Z[1],10))/255,Math.min(255,parseInt(Z[2],10))/255,Math.min(255,parseInt(Z[3],10))/255,Q);if(Z=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(Z[4]),this.setRGB(Math.min(100,parseFloat(Z[1]))/100,Math.min(100,parseFloat(Z[2]))/100,Math.min(100,parseFloat(Z[3]))/100,Q);break;case"hsl":case"hsla":if(Z=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(H))return $(Z[4]),this.setHSL(parseFloat(Z[1])/360,parseFloat(Z[2])/100,parseFloat(Z[3])/100,Q);break;default:S0("Color: Unknown color model "+J)}}else if(W=/^\#([A-Fa-f\d]+)$/.exec(J)){let Z=W[1],K=Z.length;if(K===3)return this.setRGB(parseInt(Z.charAt(0),16)/15,parseInt(Z.charAt(1),16)/15,parseInt(Z.charAt(2),16)/15,Q);else if(K===6)return this.setHex(parseInt(Z,16),Q);else S0("Color: Invalid hex color "+J)}else if(J&&J.length>0)return this.setColorName(J,Q);return this}setColorName(J,Q="srgb"){let $=xW[J.toLowerCase()];if($!==void 0)this.setHex($,Q);else S0("Color: Unknown color "+J);return this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(J){return this.r=J.r,this.g=J.g,this.b=J.b,this}copySRGBToLinear(J){return this.r=G9(J.r),this.g=G9(J.g),this.b=G9(J.b),this}copyLinearToSRGB(J){return this.r=Y8(J.r),this.g=Y8(J.g),this.b=Y8(J.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(J="srgb"){return n0.workingToColorSpace(PJ.copy(this),J),Math.round(s0(PJ.r*255,0,255))*65536+Math.round(s0(PJ.g*255,0,255))*256+Math.round(s0(PJ.b*255,0,255))}getHexString(J="srgb"){return("000000"+this.getHex(J).toString(16)).slice(-6)}getHSL(J,Q=n0.workingColorSpace){n0.workingToColorSpace(PJ.copy(this),Q);let{r:$,g:W,b:Z}=PJ,K=Math.max($,W,Z),H=Math.min($,W,Z),Y,X,U=(H+K)/2;if(H===K)Y=0,X=0;else{let q=K-H;switch(X=U<=0.5?q/(K+H):q/(2-K-H),K){case $:Y=(W-Z)/q+(W<Z?6:0);break;case W:Y=(Z-$)/q+2;break;case Z:Y=($-W)/q+4;break}Y/=6}return J.h=Y,J.s=X,J.l=U,J}getRGB(J,Q=n0.workingColorSpace){return n0.workingToColorSpace(PJ.copy(this),Q),J.r=PJ.r,J.g=PJ.g,J.b=PJ.b,J}getStyle(J="srgb"){n0.workingToColorSpace(PJ.copy(this),J);let{r:Q,g:$,b:W}=PJ;if(J!=="srgb")return`color(${J} ${Q.toFixed(3)} ${$.toFixed(3)} ${W.toFixed(3)})`;return`rgb(${Math.round(Q*255)},${Math.round($*255)},${Math.round(W*255)})`}offsetHSL(J,Q,$){return this.getHSL(k9),this.setHSL(k9.h+J,k9.s+Q,k9.l+$)}add(J){return this.r+=J.r,this.g+=J.g,this.b+=J.b,this}addColors(J,Q){return this.r=J.r+Q.r,this.g=J.g+Q.g,this.b=J.b+Q.b,this}addScalar(J){return this.r+=J,this.g+=J,this.b+=J,this}sub(J){return this.r=Math.max(0,this.r-J.r),this.g=Math.max(0,this.g-J.g),this.b=Math.max(0,this.b-J.b),this}multiply(J){return this.r*=J.r,this.g*=J.g,this.b*=J.b,this}multiplyScalar(J){return this.r*=J,this.g*=J,this.b*=J,this}lerp(J,Q){return this.r+=(J.r-this.r)*Q,this.g+=(J.g-this.g)*Q,this.b+=(J.b-this.b)*Q,this}lerpColors(J,Q,$){return this.r=J.r+(Q.r-J.r)*$,this.g=J.g+(Q.g-J.g)*$,this.b=J.b+(Q.b-J.b)*$,this}lerpHSL(J,Q){this.getHSL(k9),J.getHSL(s8);let $=r7(k9.h,s8.h,Q),W=r7(k9.s,s8.s,Q),Z=r7(k9.l,s8.l,Q);return this.setHSL($,W,Z),this}setFromVector3(J){return this.r=J.x,this.g=J.y,this.b=J.z,this}applyMatrix3(J){let Q=this.r,$=this.g,W=this.b,Z=J.elements;return this.r=Z[0]*Q+Z[3]*$+Z[6]*W,this.g=Z[1]*Q+Z[4]*$+Z[7]*W,this.b=Z[2]*Q+Z[5]*$+Z[8]*W,this}equals(J){return J.r===this.r&&J.g===this.g&&J.b===this.b}fromArray(J,Q=0){return this.r=J[Q],this.g=J[Q+1],this.b=J[Q+2],this}toArray(J=[],Q=0){return J[Q]=this.r,J[Q+1]=this.g,J[Q+2]=this.b,J}fromBufferAttribute(J,Q){return this.r=J.getX(Q),this.g=J.getY(Q),this.b=J.getZ(Q),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}var PJ=new d0;d0.NAMES=xW;class T7 extends wJ{constructor(){super();if(this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new z9,this.environmentIntensity=1,this.environmentRotation=new z9,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(J,Q){return super.copy(J,Q),this.background=J.background!==null?J.background.clone():null,this.environment=J.environment!==null?J.environment.clone():null,this.fog=J.fog!==null?J.fog.clone():null,this.backgroundBlurriness=J.backgroundBlurriness,this.backgroundIntensity=J.backgroundIntensity,this.backgroundRotation.copy(J.backgroundRotation),this.environmentIntensity=J.environmentIntensity,this.environmentRotation.copy(J.environmentRotation),this.overrideMaterial=J.overrideMaterial!==null?J.overrideMaterial.clone():null,this.matrixAutoUpdate=J.matrixAutoUpdate,this}toJSON(J){let Q=super.toJSON(J);if(this.fog!==null)Q.object.fog=this.fog.toJSON();return Q.object.backgroundBlurriness=this.backgroundBlurriness,Q.object.backgroundIntensity=this.backgroundIntensity,Q.object.backgroundRotation=this.backgroundRotation.toArray(),Q.object.environmentIntensity=this.environmentIntensity,Q.object.environmentRotation=this.environmentRotation.toArray(),Q}}var sJ=new x,H9=new x,Z6=new x,Y9=new x,r9=new x,t9=new x,L$=new x,K6=new x,H6=new x,Y6=new x,X6=new EJ,U6=new EJ,G6=new EJ;class mJ{constructor(J=new x,Q=new x,$=new x){this.a=J,this.b=Q,this.c=$}static getNormal(J,Q,$,W){W.subVectors($,Q),sJ.subVectors(J,Q),W.cross(sJ);let Z=W.lengthSq();if(Z>0)return W.multiplyScalar(1/Math.sqrt(Z));return W.set(0,0,0)}static getBarycoord(J,Q,$,W,Z){sJ.subVectors(W,Q),H9.subVectors($,Q),Z6.subVectors(J,Q);let K=sJ.dot(sJ),H=sJ.dot(H9),Y=sJ.dot(Z6),X=H9.dot(H9),U=H9.dot(Z6),q=K*X-H*H;if(q===0)return Z.set(0,0,0),null;let N=1/q,G=(X*Y-H*U)*N,D=(K*U-H*Y)*N;return Z.set(1-G-D,D,G)}static containsPoint(J,Q,$,W){if(this.getBarycoord(J,Q,$,W,Y9)===null)return!1;return Y9.x>=0&&Y9.y>=0&&Y9.x+Y9.y<=1}static getInterpolation(J,Q,$,W,Z,K,H,Y){if(this.getBarycoord(J,Q,$,W,Y9)===null){if(Y.x=0,Y.y=0,"z"in Y)Y.z=0;if("w"in Y)Y.w=0;return null}return Y.setScalar(0),Y.addScaledVector(Z,Y9.x),Y.addScaledVector(K,Y9.y),Y.addScaledVector(H,Y9.z),Y}static getInterpolatedAttribute(J,Q,$,W,Z,K){return X6.setScalar(0),U6.setScalar(0),G6.setScalar(0),X6.fromBufferAttribute(J,Q),U6.fromBufferAttribute(J,$),G6.fromBufferAttribute(J,W),K.setScalar(0),K.addScaledVector(X6,Z.x),K.addScaledVector(U6,Z.y),K.addScaledVector(G6,Z.z),K}static isFrontFacing(J,Q,$,W){return sJ.subVectors($,Q),H9.subVectors(J,Q),sJ.cross(H9).dot(W)<0}set(J,Q,$){return this.a.copy(J),this.b.copy(Q),this.c.copy($),this}setFromPointsAndIndices(J,Q,$,W){return this.a.copy(J[Q]),this.b.copy(J[$]),this.c.copy(J[W]),this}setFromAttributeAndIndices(J,Q,$,W){return this.a.fromBufferAttribute(J,Q),this.b.fromBufferAttribute(J,$),this.c.fromBufferAttribute(J,W),this}clone(){return new this.constructor().copy(this)}copy(J){return this.a.copy(J.a),this.b.copy(J.b),this.c.copy(J.c),this}getArea(){return sJ.subVectors(this.c,this.b),H9.subVectors(this.a,this.b),sJ.cross(H9).length()*0.5}getMidpoint(J){return J.addVectors(this.a,this.b).add(this.c).multiplyScalar(0.3333333333333333)}getNormal(J){return mJ.getNormal(this.a,this.b,this.c,J)}getPlane(J){return J.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(J,Q){return mJ.getBarycoord(J,this.a,this.b,this.c,Q)}getInterpolation(J,Q,$,W,Z){return mJ.getInterpolation(J,this.a,this.b,this.c,Q,$,W,Z)}containsPoint(J){return mJ.containsPoint(J,this.a,this.b,this.c)}isFrontFacing(J){return mJ.isFrontFacing(this.a,this.b,this.c,J)}intersectsBox(J){return J.intersectsTriangle(this)}closestPointToPoint(J,Q){let $=this.a,W=this.b,Z=this.c,K,H;r9.subVectors(W,$),t9.subVectors(Z,$),K6.subVectors(J,$);let Y=r9.dot(K6),X=t9.dot(K6);if(Y<=0&&X<=0)return Q.copy($);H6.subVectors(J,W);let U=r9.dot(H6),q=t9.dot(H6);if(U>=0&&q<=U)return Q.copy(W);let N=Y*q-U*X;if(N<=0&&Y>=0&&U<=0&&Y-U>0)return K=Y/(Y-U),Q.copy($).addScaledVector(r9,K);Y6.subVectors(J,Z);let G=r9.dot(Y6),D=t9.dot(Y6);if(D>=0&&G<=D)return Q.copy(Z);let k=G*X-Y*D;if(k<=0&&X>=0&&D<=0)return H=X/(X-D),Q.copy($).addScaledVector(t9,H);let B=U*D-G*q;if(B<=0&&q-U>=0&&G-D>=0)return L$.subVectors(Z,W),H=(q-U)/(q-U+(G-D)),Q.copy(W).addScaledVector(L$,H);let E=1/(B+k+N);return K=k*E,H=N*E,Q.copy($).addScaledVector(r9,K).addScaledVector(t9,H)}equals(J){return J.a.equals(this.a)&&J.b.equals(this.b)&&J.c.equals(this.c)}}class m9{constructor(J=new x(1/0,1/0,1/0),Q=new x(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=J,this.max=Q}set(J,Q){return this.min.copy(J),this.max.copy(Q),this}setFromArray(J){this.makeEmpty();for(let Q=0,$=J.length;Q<$;Q+=3)this.expandByPoint(iJ.fromArray(J,Q));return this}setFromBufferAttribute(J){this.makeEmpty();for(let Q=0,$=J.count;Q<$;Q++)this.expandByPoint(iJ.fromBufferAttribute(J,Q));return this}setFromPoints(J){this.makeEmpty();for(let Q=0,$=J.length;Q<$;Q++)this.expandByPoint(J[Q]);return this}setFromCenterAndSize(J,Q){let $=iJ.copy(Q).multiplyScalar(0.5);return this.min.copy(J).sub($),this.max.copy(J).add($),this}setFromObject(J,Q=!1){return this.makeEmpty(),this.expandByObject(J,Q)}clone(){return new this.constructor().copy(this)}copy(J){return this.min.copy(J.min),this.max.copy(J.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(J){return this.isEmpty()?J.set(0,0,0):J.addVectors(this.min,this.max).multiplyScalar(0.5)}getSize(J){return this.isEmpty()?J.set(0,0,0):J.subVectors(this.max,this.min)}expandByPoint(J){return this.min.min(J),this.max.max(J),this}expandByVector(J){return this.min.sub(J),this.max.add(J),this}expandByScalar(J){return this.min.addScalar(-J),this.max.addScalar(J),this}expandByObject(J,Q=!1){J.updateWorldMatrix(!1,!1);let $=J.geometry;if($!==void 0){let Z=$.getAttribute("position");if(Q===!0&&Z!==void 0&&J.isInstancedMesh!==!0&&J.isBatchedMesh!==!0)for(let K=0,H=Z.count;K<H;K++){if(J.isMesh===!0)J.getVertexPosition(K,iJ);else iJ.fromBufferAttribute(Z,K);iJ.applyMatrix4(J.matrixWorld),this.expandByPoint(iJ)}else{if(J.boundingBox!==void 0){if(J.boundingBox===null)J.computeBoundingBox();i8.copy(J.boundingBox)}else{if($.boundingBox===null)$.computeBoundingBox();i8.copy($.boundingBox)}i8.applyMatrix4(J.matrixWorld),this.union(i8)}}let W=J.children;for(let Z=0,K=W.length;Z<K;Z++)this.expandByObject(W[Z],Q);return this}containsPoint(J){return J.x>=this.min.x&&J.x<=this.max.x&&J.y>=this.min.y&&J.y<=this.max.y&&J.z>=this.min.z&&J.z<=this.max.z}containsBox(J){return this.min.x<=J.min.x&&J.max.x<=this.max.x&&this.min.y<=J.min.y&&J.max.y<=this.max.y&&this.min.z<=J.min.z&&J.max.z<=this.max.z}getParameter(J,Q){return Q.set((J.x-this.min.x)/(this.max.x-this.min.x),(J.y-this.min.y)/(this.max.y-this.min.y),(J.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(J){return J.max.x>=this.min.x&&J.min.x<=this.max.x&&J.max.y>=this.min.y&&J.min.y<=this.max.y&&J.max.z>=this.min.z&&J.min.z<=this.max.z}intersectsSphere(J){return this.clampPoint(J.center,iJ),iJ.distanceToSquared(J.center)<=J.radius*J.radius}intersectsPlane(J){let Q,$;if(J.normal.x>0)Q=J.normal.x*this.min.x,$=J.normal.x*this.max.x;else Q=J.normal.x*this.max.x,$=J.normal.x*this.min.x;if(J.normal.y>0)Q+=J.normal.y*this.min.y,$+=J.normal.y*this.max.y;else Q+=J.normal.y*this.max.y,$+=J.normal.y*this.min.y;if(J.normal.z>0)Q+=J.normal.z*this.min.z,$+=J.normal.z*this.max.z;else Q+=J.normal.z*this.max.z,$+=J.normal.z*this.min.z;return Q<=-J.constant&&$>=-J.constant}intersectsTriangle(J){if(this.isEmpty())return!1;this.getCenter(L8),o8.subVectors(this.max,L8),e9.subVectors(J.a,L8),J8.subVectors(J.b,L8),Q8.subVectors(J.c,L8),L9.subVectors(J8,e9),V9.subVectors(Q8,J8),y9.subVectors(e9,Q8);let Q=[0,-L9.z,L9.y,0,-V9.z,V9.y,0,-y9.z,y9.y,L9.z,0,-L9.x,V9.z,0,-V9.x,y9.z,0,-y9.x,-L9.y,L9.x,0,-V9.y,V9.x,0,-y9.y,y9.x,0];if(!N6(Q,e9,J8,Q8,o8))return!1;if(Q=[1,0,0,0,1,0,0,0,1],!N6(Q,e9,J8,Q8,o8))return!1;return a8.crossVectors(L9,V9),Q=[a8.x,a8.y,a8.z],N6(Q,e9,J8,Q8,o8)}clampPoint(J,Q){return Q.copy(J).clamp(this.min,this.max)}distanceToPoint(J){return this.clampPoint(J,iJ).distanceTo(J)}getBoundingSphere(J){if(this.isEmpty())J.makeEmpty();else this.getCenter(J.center),J.radius=this.getSize(iJ).length()*0.5;return J}intersect(J){if(this.min.max(J.min),this.max.min(J.max),this.isEmpty())this.makeEmpty();return this}union(J){return this.min.min(J.min),this.max.max(J.max),this}applyMatrix4(J){if(this.isEmpty())return this;return X9[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(J),X9[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(J),X9[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(J),X9[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(J),X9[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(J),X9[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(J),X9[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(J),X9[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(J),this.setFromPoints(X9),this}translate(J){return this.min.add(J),this.max.add(J),this}equals(J){return J.min.equals(this.min)&&J.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(J){return this.min.fromArray(J.min),this.max.fromArray(J.max),this}}var X9=[new x,new x,new x,new x,new x,new x,new x,new x],iJ=new x,i8=new m9,e9=new x,J8=new x,Q8=new x,L9=new x,V9=new x,y9=new x,L8=new x,o8=new x,a8=new x,v9=new x;function N6(J,Q,$,W,Z){for(let K=0,H=J.length-3;K<=H;K+=3){v9.fromArray(J,K);let Y=Z.x*Math.abs(v9.x)+Z.y*Math.abs(v9.y)+Z.z*Math.abs(v9.z),X=Q.dot(v9),U=$.dot(v9),q=W.dot(v9);if(Math.max(-Math.max(X,U,q),Math.min(X,U,q))>Y)return!1}return!0}var DJ=new x,r8=new JJ,KK=0;class bJ extends q9{constructor(J,Q,$=!1){super();if(Array.isArray(J))throw TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:KK++}),this.name="",this.array=J,this.itemSize=Q,this.count=J!==void 0?J.length/Q:0,this.normalized=$,this.usage=35044,this.updateRanges=[],this.gpuType=1015,this.version=0,this._normalizationScale=J!==void 0?BQ(J):void 0}onUploadCallback(){}set needsUpdate(J){if(J===!0)this.version++}setUsage(J){return this.usage=J,this}addUpdateRange(J,Q){this.updateRanges.push({start:J,count:Q})}clearUpdateRanges(){this.updateRanges.length=0}copy(J){return this.name=J.name,this.array=new J.array.constructor(J.array),this.itemSize=J.itemSize,this.count=J.count,this.normalized=J.normalized,this.usage=J.usage,this.gpuType=J.gpuType,this._normalizationScale=J._normalizationScale,this}copyAt(J,Q,$){J*=this.itemSize,$*=Q.itemSize;for(let W=0,Z=this.itemSize;W<Z;W++)this.array[J+W]=Q.array[$+W];return this}copyArray(J){return this.array.set(J),this}applyMatrix3(J){if(this.itemSize===2)for(let Q=0,$=this.count;Q<$;Q++)r8.fromBufferAttribute(this,Q),r8.applyMatrix3(J),this.setXY(Q,r8.x,r8.y);else if(this.itemSize===3)for(let Q=0,$=this.count;Q<$;Q++)DJ.fromBufferAttribute(this,Q),DJ.applyMatrix3(J),this.setXYZ(Q,DJ.x,DJ.y,DJ.z);return this}applyMatrix4(J){for(let Q=0,$=this.count;Q<$;Q++)DJ.fromBufferAttribute(this,Q),DJ.applyMatrix4(J),this.setXYZ(Q,DJ.x,DJ.y,DJ.z);return this}applyNormalMatrix(J){for(let Q=0,$=this.count;Q<$;Q++)DJ.fromBufferAttribute(this,Q),DJ.applyNormalMatrix(J),this.setXYZ(Q,DJ.x,DJ.y,DJ.z);return this}transformDirection(J){for(let Q=0,$=this.count;Q<$;Q++)DJ.fromBufferAttribute(this,Q),DJ.transformDirection(J),this.setXYZ(Q,DJ.x,DJ.y,DJ.z);return this}set(J,Q=0){return this.array.set(J,Q),this}getComponent(J,Q){let $=this.array[J*this.itemSize+Q];if(this.normalized)$=this._denormalize($);return $}setComponent(J,Q,$){if(this.normalized)$=this._normalize($);return this.array[J*this.itemSize+Q]=$,this}getX(J){let Q=this.array[J*this.itemSize];if(this.normalized)Q=this._denormalize(Q);return Q}setX(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize]=Q,this}getY(J){let Q=this.array[J*this.itemSize+1];if(this.normalized)Q=this._denormalize(Q);return Q}setY(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+1]=Q,this}getZ(J){let Q=this.array[J*this.itemSize+2];if(this.normalized)Q=this._denormalize(Q);return Q}setZ(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+2]=Q,this}getW(J){let Q=this.array[J*this.itemSize+3];if(this.normalized)Q=this._denormalize(Q);return Q}setW(J,Q){if(this.normalized)Q=this._normalize(Q);return this.array[J*this.itemSize+3]=Q,this}setXY(J,Q,$){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($);return this.array[J+0]=Q,this.array[J+1]=$,this}setXYZ(J,Q,$,W){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($),W=this._normalize(W);return this.array[J+0]=Q,this.array[J+1]=$,this.array[J+2]=W,this}setXYZW(J,Q,$,W,Z){if(J*=this.itemSize,this.normalized)Q=this._normalize(Q),$=this._normalize($),W=this._normalize(W),Z=this._normalize(Z);return this.array[J+0]=Q,this.array[J+1]=$,this.array[J+2]=W,this.array[J+3]=Z,this}onUpload(J){return this.onUploadCallback=J,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let J={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return J.name=this.name,J.usage=this.usage,J.gpuType=this.gpuType,J}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(J){let Q=this._normalizationScale;return Q!==void 0?Math.max(J/Q,-1):sZ(J,this.array)}_normalize(J){let Q=this._normalizationScale;return Q!==void 0?Math.round(J*Q):iZ(J,this.array)}}class S7 extends bJ{constructor(J,Q,$){super(new Uint16Array(J),Q,$)}}class j7 extends bJ{constructor(J,Q,$){super(new Uint32Array(J),Q,$)}}class xJ extends bJ{constructor(J,Q,$){super(new Float32Array(J),Q,$)}}var HK=new m9,V8=new x,E6=new x;class l9{constructor(J=new x,Q=-1){this.isSphere=!0,this.center=J,this.radius=Q}set(J,Q){return this.center.copy(J),this.radius=Q,this}setFromPoints(J,Q){let $=this.center;if(Q!==void 0)$.copy(Q);else HK.setFromPoints(J).getCenter($);let W=0;for(let Z=0,K=J.length;Z<K;Z++)W=Math.max(W,$.distanceToSquared(J[Z]));return this.radius=Math.sqrt(W),this}copy(J){return this.center.copy(J.center),this.radius=J.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(J){return J.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(J){return J.distanceTo(this.center)-this.radius}intersectsSphere(J){let Q=this.radius+J.radius;return J.center.distanceToSquared(this.center)<=Q*Q}intersectsBox(J){return J.intersectsSphere(this)}intersectsPlane(J){return Math.abs(J.distanceToPoint(this.center))<=this.radius}clampPoint(J,Q){let $=this.center.distanceToSquared(J);if(Q.copy(J),$>this.radius*this.radius)Q.sub(this.center).normalize(),Q.multiplyScalar(this.radius).add(this.center);return Q}getBoundingBox(J){if(this.isEmpty())return J.makeEmpty(),J;return J.set(this.center,this.center),J.expandByScalar(this.radius),J}applyMatrix4(J){return this.center.applyMatrix4(J),this.radius=this.radius*J.getMaxScaleOnAxis(),this}translate(J){return this.center.add(J),this}expandByPoint(J){if(this.isEmpty())return this.center.copy(J),this.radius=0,this;V8.subVectors(J,this.center);let Q=V8.lengthSq();if(Q>this.radius*this.radius){let $=Math.sqrt(Q),W=($-this.radius)*0.5;this.center.addScaledVector(V8,W/$),this.radius+=W}return this}union(J){if(J.isEmpty())return this;if(this.isEmpty())return this.copy(J),this;if(this.center.equals(J.center)===!0)this.radius=Math.max(this.radius,J.radius);else E6.subVectors(J.center,this.center).setLength(J.radius),this.expandByPoint(V8.copy(J.center).add(E6)),this.expandByPoint(V8.copy(J.center).sub(E6));return this}equals(J){return J.center.equals(this.center)&&J.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(J){return this.radius=J.radius,this.center.fromArray(J.center),this}}var YK=0,pJ=new UJ,q6=new wJ,$8=new x,hJ=new m9,B8=new m9,VJ=new x;class gJ extends q9{constructor(){super();this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:YK++}),this.uuid=S8(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(J){if(Array.isArray(J))this.index=new((uZ(J))?j7:S7)(J,1);else this.index=J;return this}setIndirect(J,Q=0){return this.indirect=J,this.indirectOffset=Q,this}getIndirect(){return this.indirect}getAttribute(J){return this.attributes[J]}setAttribute(J,Q){return this.attributes[J]=Q,this}deleteAttribute(J){return delete this.attributes[J],this}hasAttribute(J){return this.attributes[J]!==void 0}addGroup(J,Q,$=0){this.groups.push({start:J,count:Q,materialIndex:$})}clearGroups(){this.groups=[]}setDrawRange(J,Q){this.drawRange.start=J,this.drawRange.count=Q}applyMatrix4(J){let Q=this.attributes.position;if(Q!==void 0)Q.applyMatrix4(J),Q.needsUpdate=!0;let $=this.attributes.normal;if($!==void 0){let Z=new b0().getNormalMatrix(J);$.applyNormalMatrix(Z),$.needsUpdate=!0}let W=this.attributes.tangent;if(W!==void 0)W.transformDirection(J),W.needsUpdate=!0;if(this.boundingBox!==null)this.computeBoundingBox();if(this.boundingSphere!==null)this.computeBoundingSphere();return this._transformed=!0,this}applyQuaternion(J){return pJ.makeRotationFromQuaternion(J),this.applyMatrix4(pJ),this}rotateX(J){return pJ.makeRotationX(J),this.applyMatrix4(pJ),this}rotateY(J){return pJ.makeRotationY(J),this.applyMatrix4(pJ),this}rotateZ(J){return pJ.makeRotationZ(J),this.applyMatrix4(pJ),this}translate(J,Q,$){return pJ.makeTranslation(J,Q,$),this.applyMatrix4(pJ),this}scale(J,Q,$){return pJ.makeScale(J,Q,$),this.applyMatrix4(pJ),this}lookAt(J){return q6.lookAt(J),q6.updateMatrix(),this.applyMatrix4(q6.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter($8).negate(),this.translate($8.x,$8.y,$8.z),this}setFromPoints(J){let Q=this.getAttribute("position");if(Q===void 0){let $=[];for(let W=0,Z=J.length;W<Z;W++){let K=J[W];$.push(K.x,K.y,K.z||0)}this.setAttribute("position",new xJ($,3))}else{let $=Math.min(J.length,Q.count);for(let W=0;W<$;W++){let Z=J[W];Q.setXYZ(W,Z.x,Z.y,Z.z||0)}if(J.length>Q.count)S0("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.");Q.needsUpdate=!0}return this}computeBoundingBox(){if(this.boundingBox===null)this.boundingBox=new m9;let J=this.attributes.position,Q=this.morphAttributes.position;if(J&&J.isGLBufferAttribute){v0("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new x(-1/0,-1/0,-1/0),new x(1/0,1/0,1/0));return}if(J!==void 0){if(this.boundingBox.setFromBufferAttribute(J),Q)for(let $=0,W=Q.length;$<W;$++){let Z=Q[$];if(hJ.setFromBufferAttribute(Z),this.morphTargetsRelative)VJ.addVectors(this.boundingBox.min,hJ.min),this.boundingBox.expandByPoint(VJ),VJ.addVectors(this.boundingBox.max,hJ.max),this.boundingBox.expandByPoint(VJ);else this.boundingBox.expandByPoint(hJ.min),this.boundingBox.expandByPoint(hJ.max)}}else this.boundingBox.makeEmpty();if(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))v0('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){if(this.boundingSphere===null)this.boundingSphere=new l9;let J=this.attributes.position,Q=this.morphAttributes.position;if(J&&J.isGLBufferAttribute){v0("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new x,1/0);return}if(J){let $=this.boundingSphere.center;if(hJ.setFromBufferAttribute(J),Q)for(let Z=0,K=Q.length;Z<K;Z++){let H=Q[Z];if(B8.setFromBufferAttribute(H),this.morphTargetsRelative)VJ.addVectors(hJ.min,B8.min),hJ.expandByPoint(VJ),VJ.addVectors(hJ.max,B8.max),hJ.expandByPoint(VJ);else hJ.expandByPoint(B8.min),hJ.expandByPoint(B8.max)}hJ.getCenter($);let W=0;for(let Z=0,K=J.count;Z<K;Z++)VJ.fromBufferAttribute(J,Z),W=Math.max(W,$.distanceToSquared(VJ));if(Q)for(let Z=0,K=Q.length;Z<K;Z++){let H=Q[Z],Y=this.morphTargetsRelative;for(let X=0,U=H.count;X<U;X++){if(VJ.fromBufferAttribute(H,X),Y)$8.fromBufferAttribute(J,X),VJ.add($8);W=Math.max(W,$.distanceToSquared(VJ))}}if(this.boundingSphere.radius=Math.sqrt(W),isNaN(this.boundingSphere.radius))v0('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let J=this.index,Q=this.attributes;if(J===null||Q.position===void 0||Q.normal===void 0||Q.uv===void 0){v0("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let{position:$,normal:W,uv:Z}=Q,K=this.getAttribute("tangent");if(K===void 0||K.count!==$.count)K=new bJ(new Float32Array(4*$.count),4),this.setAttribute("tangent",K);let H=[],Y=[],X=new Uint8Array($.count);for(let L=0;L<$.count;L++)H[L]=new x,Y[L]=new x;let U=new x,q=new x,N=new x,G=new JJ,D=new JJ,k=new JJ,B=new x,E=new x;function F(L,y,l){X[L]=X[y]=X[l]=1,U.fromBufferAttribute($,L),q.fromBufferAttribute($,y),N.fromBufferAttribute($,l),G.fromBufferAttribute(Z,L),D.fromBufferAttribute(Z,y),k.fromBufferAttribute(Z,l),q.sub(U),N.sub(U),D.sub(G),k.sub(G);let j=1/(D.x*k.y-k.x*D.y);if(!isFinite(j))return;B.copy(q).multiplyScalar(k.y).addScaledVector(N,-D.y).multiplyScalar(j),E.copy(N).multiplyScalar(D.x).addScaledVector(q,-k.x).multiplyScalar(j),H[L].add(B),H[y].add(B),H[l].add(B),Y[L].add(E),Y[y].add(E),Y[l].add(E)}let I=this.groups;if(I.length===0)I=[{start:0,count:J.count}];for(let L=0,y=I.length;L<y;++L){let l=I[L],j=l.start,p=l.count;for(let t=j,P=j+p;t<P;t+=3)F(J.getX(t+0),J.getX(t+1),J.getX(t+2))}let A=new x,z=new x,_=new x,T=new x;function O(L){_.fromBufferAttribute(W,L),T.copy(_);let y=H[L];A.copy(y),A.sub(_.multiplyScalar(_.dot(y))).normalize(),z.crossVectors(T,y);let j=z.dot(Y[L])<0?-1:1;K.setXYZW(L,A.x,A.y,A.z,j)}for(let L=0,y=$.count;L<y;++L)if(X[L])O(L);this._transformed=!0}computeVertexNormals(){let J=this.index,Q=this.getAttribute("position");if(Q!==void 0){let $=this.getAttribute("normal");if($===void 0||$.count!==Q.count)$=new bJ(new Float32Array(Q.count*3),3),this.setAttribute("normal",$);else for(let N=0,G=$.count;N<G;N++)$.setXYZ(N,0,0,0);let W=new x,Z=new x,K=new x,H=new x,Y=new x,X=new x,U=new x,q=new x;if(J)for(let N=0,G=J.count;N<G;N+=3){let D=J.getX(N+0),k=J.getX(N+1),B=J.getX(N+2);W.fromBufferAttribute(Q,D),Z.fromBufferAttribute(Q,k),K.fromBufferAttribute(Q,B),U.subVectors(K,Z),q.subVectors(W,Z),U.cross(q),H.fromBufferAttribute($,D),Y.fromBufferAttribute($,k),X.fromBufferAttribute($,B),H.add(U),Y.add(U),X.add(U),$.setXYZ(D,H.x,H.y,H.z),$.setXYZ(k,Y.x,Y.y,Y.z),$.setXYZ(B,X.x,X.y,X.z)}else for(let N=0,G=Q.count;N<G;N+=3)W.fromBufferAttribute(Q,N+0),Z.fromBufferAttribute(Q,N+1),K.fromBufferAttribute(Q,N+2),U.subVectors(K,Z),q.subVectors(W,Z),U.cross(q),$.setXYZ(N+0,U.x,U.y,U.z),$.setXYZ(N+1,U.x,U.y,U.z),$.setXYZ(N+2,U.x,U.y,U.z);this.normalizeNormals(),$.needsUpdate=!0}}normalizeNormals(){let J=this.attributes.normal;for(let Q=0,$=J.count;Q<$;Q++)VJ.fromBufferAttribute(J,Q),VJ.normalize(),J.setXYZ(Q,VJ.x,VJ.y,VJ.z)}toNonIndexed(){function J(H,Y){let{array:X,itemSize:U,normalized:q}=H,N=new X.constructor(Y.length*U),G=0,D=0;for(let k=0,B=Y.length;k<B;k++){if(H.isInterleavedBufferAttribute)G=Y[k]*H.data.stride+H.offset;else G=Y[k]*U;for(let E=0;E<U;E++)N[D++]=X[G++]}return new bJ(N,U,q)}if(this.index===null)return S0("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let Q=new gJ,$=this.index.array,W=this.attributes;for(let H in W){let Y=W[H],X=J(Y,$);Q.setAttribute(H,X)}let Z=this.morphAttributes;for(let H in Z){let Y=[],X=Z[H];for(let U=0,q=X.length;U<q;U++){let N=X[U],G=J(N,$);Y.push(G)}Q.morphAttributes[H]=Y}Q.morphTargetsRelative=this.morphTargetsRelative;let K=this.groups;for(let H=0,Y=K.length;H<Y;H++){let X=K[H];Q.addGroup(X.start,X.count,X.materialIndex)}return Q}toJSON(){let J={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(J.uuid=this.uuid,J.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,J.name=this.name,Object.keys(this.userData).length>0)J.userData=this.userData;if(this.parameters!==void 0&&this._transformed!==!0){let Y=this.parameters;for(let X in Y)if(Y[X]!==void 0)J[X]=Y[X];return J}J.data={attributes:{}};let Q=this.index;if(Q!==null)J.data.index={type:Q.array.constructor.name,array:Array.prototype.slice.call(Q.array)};let $=this.attributes;for(let Y in $){let X=$[Y];J.data.attributes[Y]=X.toJSON(J.data)}let W={},Z=!1;for(let Y in this.morphAttributes){let X=this.morphAttributes[Y],U=[];for(let q=0,N=X.length;q<N;q++){let G=X[q];U.push(G.toJSON(J.data))}if(U.length>0)W[Y]=U,Z=!0}if(Z)J.data.morphAttributes=W,J.data.morphTargetsRelative=this.morphTargetsRelative;let K=this.groups;if(K.length>0)J.data.groups=JSON.parse(JSON.stringify(K));let H=this.boundingSphere;if(H!==null)J.data.boundingSphere=H.toJSON();return J}clone(){return new this.constructor().copy(this)}copy(J){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let Q={};this.name=J.name;let $=J.index;if($!==null)this.setIndex($.clone());let W=J.attributes;for(let X in W){let U=W[X];this.setAttribute(X,U.clone(Q))}let Z=J.morphAttributes;for(let X in Z){let U=[],q=Z[X];for(let N=0,G=q.length;N<G;N++)U.push(q[N].clone(Q));this.morphAttributes[X]=U}this.morphTargetsRelative=J.morphTargetsRelative;let K=J.groups;for(let X=0,U=K.length;X<U;X++){let q=K[X];this.addGroup(q.start,q.count,q.materialIndex)}let H=J.boundingBox;if(H!==null)this.boundingBox=H.clone();let Y=J.boundingSphere;if(Y!==null)this.boundingSphere=Y.clone();return this.drawRange.start=J.drawRange.start,this.drawRange.count=J.drawRange.count,this.userData=J.userData,this._transformed=J._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}var F6=new x,XK=new x,UK=new b0;class rJ{constructor(J=new x(1,0,0),Q=0){this.isPlane=!0,this.normal=J,this.constant=Q}set(J,Q){return this.normal.copy(J),this.constant=Q,this}setComponents(J,Q,$,W){return this.normal.set(J,Q,$),this.constant=W,this}setFromNormalAndCoplanarPoint(J,Q){return this.normal.copy(J),this.constant=-Q.dot(this.normal),this}setFromCoplanarPoints(J,Q,$){let W=F6.subVectors($,Q).cross(XK.subVectors(J,Q)).normalize();return this.setFromNormalAndCoplanarPoint(W,J),this}copy(J){return this.normal.copy(J.normal),this.constant=J.constant,this}normalize(){let J=1/this.normal.length();return this.normal.multiplyScalar(J),this.constant*=J,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(J){return this.normal.dot(J)+this.constant}distanceToSphere(J){return this.distanceToPoint(J.center)-J.radius}projectPoint(J,Q){return Q.copy(J).addScaledVector(this.normal,-this.distanceToPoint(J))}intersectLine(J,Q,$=!0){let W=J.delta(F6),Z=this.normal.dot(W);if(Z===0){if(this.distanceToPoint(J.start)===0)return Q.copy(J.start);return null}let K=-(J.start.dot(this.normal)+this.constant)/Z;if($===!0&&(K<0||K>1))return null;return Q.copy(J.start).addScaledVector(W,K)}intersectsLine(J){let Q=this.distanceToPoint(J.start),$=this.distanceToPoint(J.end);return Q<0&&$>0||$<0&&Q>0}intersectsBox(J){return J.intersectsPlane(this)}intersectsSphere(J){return J.intersectsPlane(this)}coplanarPoint(J){return J.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(J,Q){let $=Q||UK.getNormalMatrix(J),W=this.coplanarPoint(F6).applyMatrix4(J),Z=this.normal.applyMatrix3($).normalize();return this.constant=-W.dot(Z),this}translate(J){return this.constant-=J.dot(this.normal),this}equals(J){return J.normal.equals(this.normal)&&J.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(J){return this.normal.fromArray(J.normal),this.constant=J.constant,this}}var GK=0;class C9 extends q9{constructor(){super();this.isMaterial=!0,Object.defineProperty(this,"id",{value:GK++}),this.uuid=S8(),this.name="",this.type="Material",this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new d0(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=7680,this.stencilZFail=7680,this.stencilZPass=7680,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(J){if(this._alphaTest>0!==J>0)this.version++;this._alphaTest=J}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(J){if(J===void 0)return;for(let Q in J){let $=J[Q];if($===void 0){S0(`Material: parameter '${Q}' has value of undefined.`);continue}let W=this[Q];if(W===void 0){S0(`Material: '${Q}' is not a property of THREE.${this.type}.`);continue}if(W&&W.isColor)W.set($);else if(W&&W.isVector2&&($&&$.isVector2)||W&&W.isEuler&&($&&$.isEuler)||W&&W.isVector3&&($&&$.isVector3))W.copy($);else this[Q]=$}}toJSON(J){let Q=J===void 0||typeof J==="string";if(Q)J={textures:{},images:{}};let $={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};if($.uuid=this.uuid,$.type=this.type,$.blending=this.blending,$.side=this.side,$.shadowSide=this.shadowSide,$.vertexColors=this.vertexColors,$.opacity=this.opacity,$.transparent=this.transparent,$.blendSrc=this.blendSrc,$.blendDst=this.blendDst,$.blendEquation=this.blendEquation,$.blendSrcAlpha=this.blendSrcAlpha,$.blendDstAlpha=this.blendDstAlpha,$.blendEquationAlpha=this.blendEquationAlpha,$.blendColor=this.blendColor.getHex(),$.blendAlpha=this.blendAlpha,$.depthFunc=this.depthFunc,$.depthTest=this.depthTest,$.depthWrite=this.depthWrite,$.colorWrite=this.colorWrite,$.clipIntersection=this.clipIntersection,$.clipShadows=this.clipShadows,$.stencilWriteMask=this.stencilWriteMask,$.stencilFunc=this.stencilFunc,$.stencilRef=this.stencilRef,$.stencilFuncMask=this.stencilFuncMask,$.stencilFail=this.stencilFail,$.stencilZFail=this.stencilZFail,$.stencilZPass=this.stencilZPass,$.stencilWrite=this.stencilWrite,$.polygonOffset=this.polygonOffset,$.polygonOffsetFactor=this.polygonOffsetFactor,$.polygonOffsetUnits=this.polygonOffsetUnits,$.dithering=this.dithering,$.alphaTest=this.alphaTest,$.alphaHash=this.alphaHash,$.alphaToCoverage=this.alphaToCoverage,$.premultipliedAlpha=this.premultipliedAlpha,$.forceSinglePass=this.forceSinglePass,$.allowOverride=this.allowOverride,$.visible=this.visible,$.toneMapped=this.toneMapped,$.name=this.name,this.color&&this.color.isColor)$.color=this.color.getHex();if(this.roughness!==void 0)$.roughness=this.roughness;if(this.metalness!==void 0)$.metalness=this.metalness;if(this.sheen!==void 0)$.sheen=this.sheen;if(this.sheenColor&&this.sheenColor.isColor)$.sheenColor=this.sheenColor.getHex();if(this.sheenRoughness!==void 0)$.sheenRoughness=this.sheenRoughness;if(this.emissive&&this.emissive.isColor)$.emissive=this.emissive.getHex();if(this.emissiveIntensity!==void 0)$.emissiveIntensity=this.emissiveIntensity;if(this.specular&&this.specular.isColor)$.specular=this.specular.getHex();if(this.specularIntensity!==void 0)$.specularIntensity=this.specularIntensity;if(this.specularColor&&this.specularColor.isColor)$.specularColor=this.specularColor.getHex();if(this.shininess!==void 0)$.shininess=this.shininess;if(this.clearcoat!==void 0)$.clearcoat=this.clearcoat;if(this.clearcoatRoughness!==void 0)$.clearcoatRoughness=this.clearcoatRoughness;if(this.diffuseRoughness!==void 0)$.diffuseRoughness=this.diffuseRoughness;if(this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture)$.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(J).uuid;if(this.clearcoatMap&&this.clearcoatMap.isTexture)$.clearcoatMap=this.clearcoatMap.toJSON(J).uuid;if(this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture)$.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(J).uuid;if(this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture)$.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(J).uuid,$.clearcoatNormalScale=this.clearcoatNormalScale.toArray();if(this.sheenColorMap&&this.sheenColorMap.isTexture)$.sheenColorMap=this.sheenColorMap.toJSON(J).uuid;if(this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture)$.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(J).uuid;if(this.dispersion!==void 0)$.dispersion=this.dispersion;if(this.retroreflectivity!==void 0)$.retroreflectivity=this.retroreflectivity;if(this.iridescence!==void 0)$.iridescence=this.iridescence;if(this.iridescenceIOR!==void 0)$.iridescenceIOR=this.iridescenceIOR;if(this.iridescenceThicknessMinimum!==void 0)$.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum;if(this.iridescenceThicknessMaximum!==void 0)$.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum;if(this.iridescenceMap&&this.iridescenceMap.isTexture)$.iridescenceMap=this.iridescenceMap.toJSON(J).uuid;if(this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture)$.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(J).uuid;if(this.anisotropy!==void 0)$.anisotropy=this.anisotropy;if(this.anisotropyRotation!==void 0)$.anisotropyRotation=this.anisotropyRotation;if(this.anisotropyMap&&this.anisotropyMap.isTexture)$.anisotropyMap=this.anisotropyMap.toJSON(J).uuid;if(this.map&&this.map.isTexture)$.map=this.map.toJSON(J).uuid;if(this.matcap&&this.matcap.isTexture)$.matcap=this.matcap.toJSON(J).uuid;if(this.alphaMap&&this.alphaMap.isTexture)$.alphaMap=this.alphaMap.toJSON(J).uuid;if(this.lightMap&&this.lightMap.isTexture)$.lightMap=this.lightMap.toJSON(J).uuid,$.lightMapIntensity=this.lightMapIntensity;if(this.aoMap&&this.aoMap.isTexture)$.aoMap=this.aoMap.toJSON(J).uuid,$.aoMapIntensity=this.aoMapIntensity;if(this.bumpMap&&this.bumpMap.isTexture)$.bumpMap=this.bumpMap.toJSON(J).uuid,$.bumpScale=this.bumpScale;if(this.normalMap&&this.normalMap.isTexture)$.normalMap=this.normalMap.toJSON(J).uuid,$.normalMapType=this.normalMapType,$.normalScale=this.normalScale.toArray();if(this.displacementMap&&this.displacementMap.isTexture)$.displacementMap=this.displacementMap.toJSON(J).uuid,$.displacementScale=this.displacementScale,$.displacementBias=this.displacementBias;if(this.roughnessMap&&this.roughnessMap.isTexture)$.roughnessMap=this.roughnessMap.toJSON(J).uuid;if(this.metalnessMap&&this.metalnessMap.isTexture)$.metalnessMap=this.metalnessMap.toJSON(J).uuid;if(this.emissiveMap&&this.emissiveMap.isTexture)$.emissiveMap=this.emissiveMap.toJSON(J).uuid;if(this.specularMap&&this.specularMap.isTexture)$.specularMap=this.specularMap.toJSON(J).uuid;if(this.specularIntensityMap&&this.specularIntensityMap.isTexture)$.specularIntensityMap=this.specularIntensityMap.toJSON(J).uuid;if(this.specularColorMap&&this.specularColorMap.isTexture)$.specularColorMap=this.specularColorMap.toJSON(J).uuid;if(this.envMap&&this.envMap.isTexture){if($.envMap=this.envMap.toJSON(J).uuid,this.combine!==void 0)$.combine=this.combine}if(this.envMapRotation!==void 0)$.envMapRotation=this.envMapRotation.toArray();if(this.envMapIntensity!==void 0)$.envMapIntensity=this.envMapIntensity;if(this.reflectivity!==void 0)$.reflectivity=this.reflectivity;if(this.refractionRatio!==void 0)$.refractionRatio=this.refractionRatio;if(this.gradientMap&&this.gradientMap.isTexture)$.gradientMap=this.gradientMap.toJSON(J).uuid;if(this.transmission!==void 0)$.transmission=this.transmission;if(this.transmissionMap&&this.transmissionMap.isTexture)$.transmissionMap=this.transmissionMap.toJSON(J).uuid;if(this.thickness!==void 0)$.thickness=this.thickness;if(this.thicknessMap&&this.thicknessMap.isTexture)$.thicknessMap=this.thicknessMap.toJSON(J).uuid;if(this.attenuationDistance!==void 0)$.attenuationDistance=this.attenuationDistance;if(this.attenuationColor!==void 0)$.attenuationColor=this.attenuationColor.getHex();if(this.size!==void 0)$.size=this.size;if(this.sizeAttenuation!==void 0)$.sizeAttenuation=this.sizeAttenuation;if(Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0)$.clippingPlanes=this.clippingPlanes.map((Z)=>Z.toJSON());if(this.rotation!==void 0)$.rotation=this.rotation;if(this.depthPacking!==void 0)$.depthPacking=this.depthPacking;if(this.linewidth!==void 0)$.linewidth=this.linewidth;if(this.linecap!==void 0)$.linecap=this.linecap;if(this.linejoin!==void 0)$.linejoin=this.linejoin;if(this.dashSize!==void 0)$.dashSize=this.dashSize;if(this.gapSize!==void 0)$.gapSize=this.gapSize;if(this.scale!==void 0)$.scale=this.scale;if(this.wireframe!==void 0)$.wireframe=this.wireframe;if(this.wireframeLinewidth!==void 0)$.wireframeLinewidth=this.wireframeLinewidth;if(this.wireframeLinecap!==void 0)$.wireframeLinecap=this.wireframeLinecap;if(this.wireframeLinejoin!==void 0)$.wireframeLinejoin=this.wireframeLinejoin;if(this.flatShading!==void 0)$.flatShading=this.flatShading;if(this.fog!==void 0)$.fog=this.fog;if(Object.keys(this.userData).length>0)$.userData=this.userData;function W(Z){let K=[];for(let H in Z){let Y=Z[H];delete Y.metadata,K.push(Y)}return K}if(Q){let Z=W(J.textures),K=W(J.images);if(Z.length>0)$.textures=Z;if(K.length>0)$.images=K}return $}fromJSON(J,Q){if(J.uuid!==void 0)this.uuid=J.uuid;if(J.name!==void 0)this.name=J.name;if(J.color!==void 0&&this.color!==void 0)this.color.setHex(J.color);if(J.roughness!==void 0)this.roughness=J.roughness;if(J.metalness!==void 0)this.metalness=J.metalness;if(J.sheen!==void 0)this.sheen=J.sheen;if(J.sheenColor!==void 0)this.sheenColor=new d0().setHex(J.sheenColor);if(J.sheenRoughness!==void 0)this.sheenRoughness=J.sheenRoughness;if(J.emissive!==void 0&&this.emissive!==void 0)this.emissive.setHex(J.emissive);if(J.specular!==void 0&&this.specular!==void 0)this.specular.setHex(J.specular);if(J.specularIntensity!==void 0)this.specularIntensity=J.specularIntensity;if(J.specularColor!==void 0&&this.specularColor!==void 0)this.specularColor.setHex(J.specularColor);if(J.shininess!==void 0)this.shininess=J.shininess;if(J.clearcoat!==void 0)this.clearcoat=J.clearcoat;if(J.clearcoatRoughness!==void 0)this.clearcoatRoughness=J.clearcoatRoughness;if(J.diffuseRoughness!==void 0)this.diffuseRoughness=J.diffuseRoughness;if(J.dispersion!==void 0)this.dispersion=J.dispersion;if(J.retroreflectivity!==void 0)this.retroreflectivity=J.retroreflectivity;if(J.iridescence!==void 0)this.iridescence=J.iridescence;if(J.iridescenceIOR!==void 0)this.iridescenceIOR=J.iridescenceIOR;if(J.iridescenceThicknessMinimum!==void 0)this.iridescenceThicknessMinimum=J.iridescenceThicknessMinimum;if(J.iridescenceThicknessMaximum!==void 0)this.iridescenceThicknessMaximum=J.iridescenceThicknessMaximum;if(J.iridescenceThicknessRange!==void 0)this.iridescenceThicknessMinimum=J.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=J.iridescenceThicknessRange[1];if(J.transmission!==void 0)this.transmission=J.transmission;if(J.thickness!==void 0)this.thickness=J.thickness;if(J.attenuationDistance!==void 0)this.attenuationDistance=J.attenuationDistance;if(J.attenuationColor!==void 0&&this.attenuationColor!==void 0)this.attenuationColor.setHex(J.attenuationColor);if(J.anisotropy!==void 0)this.anisotropy=J.anisotropy;if(J.anisotropyRotation!==void 0)this.anisotropyRotation=J.anisotropyRotation;if(J.fog!==void 0)this.fog=J.fog;if(J.flatShading!==void 0)this.flatShading=J.flatShading;if(J.blending!==void 0)this.blending=J.blending;if(J.combine!==void 0)this.combine=J.combine;if(J.side!==void 0)this.side=J.side;if(J.shadowSide!==void 0)this.shadowSide=J.shadowSide;if(J.opacity!==void 0)this.opacity=J.opacity;if(J.transparent!==void 0)this.transparent=J.transparent;if(J.alphaTest!==void 0)this.alphaTest=J.alphaTest;if(J.alphaHash!==void 0)this.alphaHash=J.alphaHash;if(J.depthFunc!==void 0)this.depthFunc=J.depthFunc;if(J.depthTest!==void 0)this.depthTest=J.depthTest;if(J.depthWrite!==void 0)this.depthWrite=J.depthWrite;if(J.colorWrite!==void 0)this.colorWrite=J.colorWrite;if(J.clippingPlanes!==void 0)this.clippingPlanes=J.clippingPlanes.map(($)=>new rJ().fromJSON($));if(J.clipIntersection!==void 0)this.clipIntersection=J.clipIntersection;if(J.clipShadows!==void 0)this.clipShadows=J.clipShadows;if(J.depthPacking!==void 0)this.depthPacking=J.depthPacking;if(J.blendSrc!==void 0)this.blendSrc=J.blendSrc;if(J.blendDst!==void 0)this.blendDst=J.blendDst;if(J.blendEquation!==void 0)this.blendEquation=J.blendEquation;if(J.blendSrcAlpha!==void 0)this.blendSrcAlpha=J.blendSrcAlpha;if(J.blendDstAlpha!==void 0)this.blendDstAlpha=J.blendDstAlpha;if(J.blendEquationAlpha!==void 0)this.blendEquationAlpha=J.blendEquationAlpha;if(J.blendColor!==void 0&&this.blendColor!==void 0)this.blendColor.setHex(J.blendColor);if(J.blendAlpha!==void 0)this.blendAlpha=J.blendAlpha;if(J.stencilWriteMask!==void 0)this.stencilWriteMask=J.stencilWriteMask;if(J.stencilFunc!==void 0)this.stencilFunc=J.stencilFunc;if(J.stencilRef!==void 0)this.stencilRef=J.stencilRef;if(J.stencilFuncMask!==void 0)this.stencilFuncMask=J.stencilFuncMask;if(J.stencilFail!==void 0)this.stencilFail=J.stencilFail;if(J.stencilZFail!==void 0)this.stencilZFail=J.stencilZFail;if(J.stencilZPass!==void 0)this.stencilZPass=J.stencilZPass;if(J.stencilWrite!==void 0)this.stencilWrite=J.stencilWrite;if(J.wireframe!==void 0)this.wireframe=J.wireframe;if(J.wireframeLinewidth!==void 0)this.wireframeLinewidth=J.wireframeLinewidth;if(J.wireframeLinecap!==void 0)this.wireframeLinecap=J.wireframeLinecap;if(J.wireframeLinejoin!==void 0)this.wireframeLinejoin=J.wireframeLinejoin;if(J.rotation!==void 0)this.rotation=J.rotation;if(J.linewidth!==void 0)this.linewidth=J.linewidth;if(J.linecap!==void 0)this.linecap=J.linecap;if(J.linejoin!==void 0)this.linejoin=J.linejoin;if(J.dashSize!==void 0)this.dashSize=J.dashSize;if(J.gapSize!==void 0)this.gapSize=J.gapSize;if(J.scale!==void 0)this.scale=J.scale;if(J.polygonOffset!==void 0)this.polygonOffset=J.polygonOffset;if(J.polygonOffsetFactor!==void 0)this.polygonOffsetFactor=J.polygonOffsetFactor;if(J.polygonOffsetUnits!==void 0)this.polygonOffsetUnits=J.polygonOffsetUnits;if(J.dithering!==void 0)this.dithering=J.dithering;if(J.alphaToCoverage!==void 0)this.alphaToCoverage=J.alphaToCoverage;if(J.premultipliedAlpha!==void 0)this.premultipliedAlpha=J.premultipliedAlpha;if(J.forceSinglePass!==void 0)this.forceSinglePass=J.forceSinglePass;if(J.allowOverride!==void 0)this.allowOverride=J.allowOverride;if(J.visible!==void 0)this.visible=J.visible;if(J.toneMapped!==void 0)this.toneMapped=J.toneMapped;if(J.userData!==void 0)this.userData=J.userData;if(J.vertexColors!==void 0)if(typeof J.vertexColors==="number")this.vertexColors=J.vertexColors>0;else this.vertexColors=J.vertexColors;if(J.size!==void 0)this.size=J.size;if(J.sizeAttenuation!==void 0)this.sizeAttenuation=J.sizeAttenuation;if(J.map!==void 0)this.map=Q[J.map]||null;if(J.matcap!==void 0)this.matcap=Q[J.matcap]||null;if(J.alphaMap!==void 0)this.alphaMap=Q[J.alphaMap]||null;if(J.bumpMap!==void 0)this.bumpMap=Q[J.bumpMap]||null;if(J.bumpScale!==void 0)this.bumpScale=J.bumpScale;if(J.normalMap!==void 0)this.normalMap=Q[J.normalMap]||null;if(J.normalMapType!==void 0)this.normalMapType=J.normalMapType;if(J.normalScale!==void 0){let $=J.normalScale;if(Array.isArray($)===!1)$=[$,$];this.normalScale=new JJ().fromArray($)}if(J.displacementMap!==void 0)this.displacementMap=Q[J.displacementMap]||null;if(J.displacementScale!==void 0)this.displacementScale=J.displacementScale;if(J.displacementBias!==void 0)this.displacementBias=J.displacementBias;if(J.roughnessMap!==void 0)this.roughnessMap=Q[J.roughnessMap]||null;if(J.metalnessMap!==void 0)this.metalnessMap=Q[J.metalnessMap]||null;if(J.emissiveMap!==void 0)this.emissiveMap=Q[J.emissiveMap]||null;if(J.emissiveIntensity!==void 0)this.emissiveIntensity=J.emissiveIntensity;if(J.specularMap!==void 0)this.specularMap=Q[J.specularMap]||null;if(J.specularIntensityMap!==void 0)this.specularIntensityMap=Q[J.specularIntensityMap]||null;if(J.specularColorMap!==void 0)this.specularColorMap=Q[J.specularColorMap]||null;if(J.envMap!==void 0)this.envMap=Q[J.envMap]||null;if(J.envMapRotation!==void 0)this.envMapRotation.fromArray(J.envMapRotation);if(J.envMapIntensity!==void 0)this.envMapIntensity=J.envMapIntensity;if(J.reflectivity!==void 0)this.reflectivity=J.reflectivity;if(J.refractionRatio!==void 0)this.refractionRatio=J.refractionRatio;if(J.lightMap!==void 0)this.lightMap=Q[J.lightMap]||null;if(J.lightMapIntensity!==void 0)this.lightMapIntensity=J.lightMapIntensity;if(J.aoMap!==void 0)this.aoMap=Q[J.aoMap]||null;if(J.aoMapIntensity!==void 0)this.aoMapIntensity=J.aoMapIntensity;if(J.gradientMap!==void 0)this.gradientMap=Q[J.gradientMap]||null;if(J.clearcoatMap!==void 0)this.clearcoatMap=Q[J.clearcoatMap]||null;if(J.clearcoatRoughnessMap!==void 0)this.clearcoatRoughnessMap=Q[J.clearcoatRoughnessMap]||null;if(J.clearcoatNormalMap!==void 0)this.clearcoatNormalMap=Q[J.clearcoatNormalMap]||null;if(J.clearcoatNormalScale!==void 0)this.clearcoatNormalScale=new JJ().fromArray(J.clearcoatNormalScale);if(J.diffuseRoughnessMap!==void 0)this.diffuseRoughnessMap=Q[J.diffuseRoughnessMap]||null;if(J.iridescenceMap!==void 0)this.iridescenceMap=Q[J.iridescenceMap]||null;if(J.iridescenceThicknessMap!==void 0)this.iridescenceThicknessMap=Q[J.iridescenceThicknessMap]||null;if(J.transmissionMap!==void 0)this.transmissionMap=Q[J.transmissionMap]||null;if(J.thicknessMap!==void 0)this.thicknessMap=Q[J.thicknessMap]||null;if(J.anisotropyMap!==void 0)this.anisotropyMap=Q[J.anisotropyMap]||null;if(J.sheenColorMap!==void 0)this.sheenColorMap=Q[J.sheenColorMap]||null;if(J.sheenRoughnessMap!==void 0)this.sheenRoughnessMap=Q[J.sheenRoughnessMap]||null;return this}clone(){return new this.constructor().copy(this)}copy(J){this.name=J.name,this.blending=J.blending,this.side=J.side,this.vertexColors=J.vertexColors,this.opacity=J.opacity,this.transparent=J.transparent,this.blendSrc=J.blendSrc,this.blendDst=J.blendDst,this.blendEquation=J.blendEquation,this.blendSrcAlpha=J.blendSrcAlpha,this.blendDstAlpha=J.blendDstAlpha,this.blendEquationAlpha=J.blendEquationAlpha,this.blendColor.copy(J.blendColor),this.blendAlpha=J.blendAlpha,this.depthFunc=J.depthFunc,this.depthTest=J.depthTest,this.depthWrite=J.depthWrite,this.stencilWriteMask=J.stencilWriteMask,this.stencilFunc=J.stencilFunc,this.stencilRef=J.stencilRef,this.stencilFuncMask=J.stencilFuncMask,this.stencilFail=J.stencilFail,this.stencilZFail=J.stencilZFail,this.stencilZPass=J.stencilZPass,this.stencilWrite=J.stencilWrite;let Q=J.clippingPlanes,$=null;if(Q!==null){let W=Q.length;$=Array(W);for(let Z=0;Z!==W;++Z)$[Z]=Q[Z].clone()}return this.clippingPlanes=$,this.clipIntersection=J.clipIntersection,this.clipShadows=J.clipShadows,this.shadowSide=J.shadowSide,this.colorWrite=J.colorWrite,this.precision=J.precision,this.polygonOffset=J.polygonOffset,this.polygonOffsetFactor=J.polygonOffsetFactor,this.polygonOffsetUnits=J.polygonOffsetUnits,this.dithering=J.dithering,this.alphaTest=J.alphaTest,this.alphaHash=J.alphaHash,this.alphaToCoverage=J.alphaToCoverage,this.premultipliedAlpha=J.premultipliedAlpha,this.forceSinglePass=J.forceSinglePass,this.allowOverride=J.allowOverride,this.visible=J.visible,this.toneMapped=J.toneMapped,this.userData=JSON.parse(JSON.stringify(J.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(J){if(J===!0)this.version++}}var U9=new x,D6=new x,t8=new x,e8=new x;class v8{constructor(J=new x,Q=new x(0,0,-1)){this.origin=J,this.direction=Q}set(J,Q){return this.origin.copy(J),this.direction.copy(Q),this}copy(J){return this.origin.copy(J.origin),this.direction.copy(J.direction),this}at(J,Q){return Q.copy(this.origin).addScaledVector(this.direction,J)}lookAt(J){return this.direction.copy(J).sub(this.origin).normalize(),this}recast(J){return this.origin.copy(this.at(J,U9)),this}closestPointToPoint(J,Q){Q.subVectors(J,this.origin);let $=Q.dot(this.direction);if($<0)return Q.copy(this.origin);return Q.copy(this.origin).addScaledVector(this.direction,$)}distanceToPoint(J){return Math.sqrt(this.distanceSqToPoint(J))}distanceSqToPoint(J){let Q=U9.subVectors(J,this.origin).dot(this.direction);if(Q<0)return this.origin.distanceToSquared(J);return U9.copy(this.origin).addScaledVector(this.direction,Q),U9.distanceToSquared(J)}distanceSqToSegment(J,Q,$,W){D6.copy(J).add(Q).multiplyScalar(0.5),t8.copy(Q).sub(J).normalize(),e8.copy(this.origin).sub(D6);let Z=J.distanceTo(Q)*0.5,K=-this.direction.dot(t8),H=e8.dot(this.direction),Y=-e8.dot(t8),X=e8.lengthSq(),U=Math.abs(1-K*K),q,N,G,D;if(U>0)if(q=K*Y-H,N=K*H-Y,D=Z*U,q>=0)if(N>=-D)if(N<=D){let k=1/U;q*=k,N*=k,G=q*(q+K*N+2*H)+N*(K*q+N+2*Y)+X}else N=Z,q=Math.max(0,-(K*N+H)),G=-q*q+N*(N+2*Y)+X;else N=-Z,q=Math.max(0,-(K*N+H)),G=-q*q+N*(N+2*Y)+X;else if(N<=-D)q=Math.max(0,-(-K*Z+H)),N=q>0?-Z:Math.min(Math.max(-Z,-Y),Z),G=-q*q+N*(N+2*Y)+X;else if(N<=D)q=0,N=Math.min(Math.max(-Z,-Y),Z),G=N*(N+2*Y)+X;else q=Math.max(0,-(K*Z+H)),N=q>0?Z:Math.min(Math.max(-Z,-Y),Z),G=-q*q+N*(N+2*Y)+X;else N=K>0?-Z:Z,q=Math.max(0,-(K*N+H)),G=-q*q+N*(N+2*Y)+X;if($)$.copy(this.origin).addScaledVector(this.direction,q);if(W)W.copy(D6).addScaledVector(t8,N);return G}intersectSphere(J,Q){if(J.radius<0)return null;U9.subVectors(J.center,this.origin);let $=U9.dot(this.direction),W=U9.dot(U9)-$*$,Z=J.radius*J.radius;if(W>Z)return null;let K=Math.sqrt(Z-W),H=$-K,Y=$+K;if(Y<0)return null;if(H<0)return this.at(Y,Q);return this.at(H,Q)}intersectsSphere(J){if(J.radius<0)return!1;return this.distanceSqToPoint(J.center)<=J.radius*J.radius}distanceToPlane(J){let Q=J.normal.dot(this.direction);if(Q===0){if(J.distanceToPoint(this.origin)===0)return 0;return null}let $=-(this.origin.dot(J.normal)+J.constant)/Q;return $>=0?$:null}intersectPlane(J,Q){let $=this.distanceToPlane(J);if($===null)return null;return this.at($,Q)}intersectsPlane(J){let Q=J.distanceToPoint(this.origin);if(Q===0)return!0;if(J.normal.dot(this.direction)*Q<0)return!0;return!1}intersectBox(J,Q){let $,W,Z,K,H,Y,X=1/this.direction.x,U=1/this.direction.y,q=1/this.direction.z,N=this.origin;if(X>=0)$=(J.min.x-N.x)*X,W=(J.max.x-N.x)*X;else $=(J.max.x-N.x)*X,W=(J.min.x-N.x)*X;if(U>=0)Z=(J.min.y-N.y)*U,K=(J.max.y-N.y)*U;else Z=(J.max.y-N.y)*U,K=(J.min.y-N.y)*U;if($>K||Z>W)return null;if(Z>$||isNaN($))$=Z;if(K<W||isNaN(W))W=K;if(q>=0)H=(J.min.z-N.z)*q,Y=(J.max.z-N.z)*q;else H=(J.max.z-N.z)*q,Y=(J.min.z-N.z)*q;if($>Y||H>W)return null;if(H>$||$!==$)$=H;if(Y<W||W!==W)W=Y;if(W<0)return null;return this.at($>=0?$:W,Q)}intersectsBox(J){return this.intersectBox(J,U9)!==null}intersectTriangle(J,Q,$,W,Z){let K=this.origin,H=this.direction,Y=H.x,X=H.y,U=H.z,q=J.x-K.x,N=J.y-K.y,G=J.z-K.z,D=Q.x-K.x,k=Q.y-K.y,B=Q.z-K.z,E=$.x-K.x,F=$.y-K.y,I=$.z-K.z,A=Math.abs(Y),z=Math.abs(X),_=Math.abs(U),T,O,L,y,l,j,p,t,P,n,o,h;if(A>=z&&A>=_)if(L=Y,j=q,P=D,h=E,Y>=0)T=X,O=U,y=N,l=G,p=k,t=B,n=F,o=I;else T=U,O=X,y=G,l=N,p=B,t=k,n=I,o=F;else if(z>=_)if(L=X,j=N,P=k,h=F,X>=0)T=U,O=Y,y=G,l=q,p=B,t=D,n=I,o=E;else T=Y,O=U,y=q,l=G,p=D,t=B,n=E,o=I;else if(L=U,j=G,P=B,h=I,U>=0)T=Y,O=X,y=q,l=N,p=D,t=k,n=E,o=F;else T=X,O=Y,y=N,l=q,p=k,t=D,n=F,o=E;if(L===0)return null;let Z0=T/L,d=O/L,a=1/L,Q0=y-Z0*j,M0=l-d*j,i=p-Z0*P,$0=t-d*P,k0=n-Z0*h,A0=o-d*h,P0=k0*$0-A0*i,R0=Q0*A0-M0*k0,a0=i*M0-$0*Q0;if(W){if(P0<0||R0<0||a0<0)return null}else if((P0<0||R0<0||a0<0)&&(P0>0||R0>0||a0>0))return null;let g0=P0+R0+a0;if(g0===0)return null;let f0=a*(P0*j+R0*P+a0*h);if(g0>0?f0<0:f0>0)return null;return this.at(f0/g0,Z)}applyMatrix4(J){return this.origin.applyMatrix4(J),this.direction.transformDirection(J),this}equals(J){return J.origin.equals(this.origin)&&J.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class _Q extends C9{constructor(J){super();this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new d0(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new z9,this.combine=0,this.reflectivity=1,this.refractionRatio=0.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.color.copy(J.color),this.map=J.map,this.lightMap=J.lightMap,this.lightMapIntensity=J.lightMapIntensity,this.aoMap=J.aoMap,this.aoMapIntensity=J.aoMapIntensity,this.specularMap=J.specularMap,this.alphaMap=J.alphaMap,this.envMap=J.envMap,this.envMapRotation.copy(J.envMapRotation),this.combine=J.combine,this.reflectivity=J.reflectivity,this.refractionRatio=J.refractionRatio,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this.wireframeLinecap=J.wireframeLinecap,this.wireframeLinejoin=J.wireframeLinejoin,this.fog=J.fog,this}}var V$=new UJ,f9=new v8,J7=new l9,B$=new x,Q7=new x,$7=new x,W7=new x,O6=new x,Z7=new x,z$=new x,K7=new x;class D9 extends wJ{constructor(J=new gJ,Q=new _Q){super();this.isMesh=!0,this.type="Mesh",this.geometry=J,this.material=Q,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(J,Q){if(super.copy(J,Q),J.morphTargetInfluences!==void 0)this.morphTargetInfluences=J.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(J.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},J.morphTargetDictionary);else this.morphTargetDictionary=void 0;return this.material=Array.isArray(J.material)?J.material.slice():J.material,this.geometry=J.geometry,this}updateMorphTargets(){let Q=this.geometry.morphAttributes,$=Object.keys(Q);if($.length>0){let W=Q[$[0]];if(W!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let Z=0,K=W.length;Z<K;Z++){let H=W[Z].name||String(Z);this.morphTargetInfluences.push(0),this.morphTargetDictionary[H]=Z}}}}getVertexPosition(J,Q){let $=this.geometry,W=$.attributes.position,Z=$.morphAttributes.position,K=$.morphTargetsRelative;Q.fromBufferAttribute(W,J);let H=this.morphTargetInfluences;if(Z&&H){Z7.set(0,0,0);for(let Y=0,X=Z.length;Y<X;Y++){let U=H[Y],q=Z[Y];if(U===0)continue;if(O6.fromBufferAttribute(q,J),K)Z7.addScaledVector(O6,U);else Z7.addScaledVector(O6.sub(Q),U)}Q.add(Z7)}return Q}intersectsFrustum(J){return J.intersectsObject(this)}raycast(J,Q){let $=this.geometry,W=this.material,Z=this.matrixWorld;if(W===void 0)return;if($.boundingSphere===null)$.computeBoundingSphere();if(J7.copy($.boundingSphere),J7.applyMatrix4(Z),f9.copy(J.ray).recast(J.near),J7.containsPoint(f9.origin)===!1){if(f9.intersectSphere(J7,B$)===null)return;if(f9.origin.distanceToSquared(B$)>(J.far-J.near)**2)return}if(V$.copy(Z).invert(),f9.copy(J.ray).applyMatrix4(V$),$.boundingBox!==null){if(f9.intersectsBox($.boundingBox)===!1)return}this._computeIntersections(J,Q,f9)}_computeIntersections(J,Q,$){let W,Z=this.geometry,K=this.material,H=Z.index,Y=Z.attributes.position,X=Z.attributes.uv,U=Z.attributes.uv1,q=Z.attributes.normal,N=Z.groups,G=Z.drawRange;if(H!==null)if(Array.isArray(K))for(let D=0,k=N.length;D<k;D++){let B=N[D],E=K[B.materialIndex],F=Math.max(B.start,G.start),I=Math.min(H.count,Math.min(B.start+B.count,G.start+G.count));for(let A=F,z=I;A<z;A+=3){let _=H.getX(A),T=H.getX(A+1),O=H.getX(A+2);if(W=H7(this,E,J,$,X,U,q,_,T,O),W)W.faceIndex=Math.floor(A/3),W.face.materialIndex=B.materialIndex,Q.push(W)}}else{let D=Math.max(0,G.start),k=Math.min(H.count,G.start+G.count);for(let B=D,E=k;B<E;B+=3){let F=H.getX(B),I=H.getX(B+1),A=H.getX(B+2);if(W=H7(this,K,J,$,X,U,q,F,I,A),W)W.faceIndex=Math.floor(B/3),Q.push(W)}}else if(Y!==void 0)if(Array.isArray(K))for(let D=0,k=N.length;D<k;D++){let B=N[D],E=K[B.materialIndex],F=Math.max(B.start,G.start),I=Math.min(Y.count,Math.min(B.start+B.count,G.start+G.count));for(let A=F,z=I;A<z;A+=3){let _=A,T=A+1,O=A+2;if(W=H7(this,E,J,$,X,U,q,_,T,O),W)W.faceIndex=Math.floor(A/3),W.face.materialIndex=B.materialIndex,Q.push(W)}}else{let D=Math.max(0,G.start),k=Math.min(Y.count,G.start+G.count);for(let B=D,E=k;B<E;B+=3){let F=B,I=B+1,A=B+2;if(W=H7(this,K,J,$,X,U,q,F,I,A),W)W.faceIndex=Math.floor(B/3),Q.push(W)}}}}function NK(J,Q,$,W,Z,K,H,Y){let X;if(Q.side===1)X=W.intersectTriangle(H,K,Z,!0,Y);else X=W.intersectTriangle(Z,K,H,Q.side===0,Y);if(X===null)return null;K7.copy(Y),K7.applyMatrix4(J.matrixWorld);let U=$.ray.origin.distanceTo(K7);if(U<$.near||U>$.far)return null;return{distance:U,point:K7.clone(),object:J}}function H7(J,Q,$,W,Z,K,H,Y,X,U){J.getVertexPosition(Y,Q7),J.getVertexPosition(X,$7),J.getVertexPosition(U,W7);let q=NK(J,Q,$,W,Q7,$7,W7,z$);if(q){let N=new x;if(mJ.getBarycoord(z$,Q7,$7,W7,N),Z)q.uv=mJ.getInterpolatedAttribute(Z,Y,X,U,N,new JJ);if(K)q.uv1=mJ.getInterpolatedAttribute(K,Y,X,U,N,new JJ);if(H){if(q.normal=mJ.getInterpolatedAttribute(H,Y,X,U,N,new x),q.normal.dot(W.direction)>0)q.normal.multiplyScalar(-1)}let G={a:Y,b:X,c:U,normal:new x,materialIndex:0};mJ.getNormal(Q7,$7,W7,G.normal),q.face=G,q.barycoord=N}return q}class PQ extends CJ{constructor(J=null,Q=1,$=1,W,Z,K,H,Y,X=1003,U=1003,q,N){super(null,K,H,Y,X,U,W,Z,q,N);this.isDataTexture=!0,this.image={data:J,width:Q,height:$},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}var h9=new l9,EK=new JJ(0.5,0.5),Y7=new x;class U8{constructor(J=new rJ,Q=new rJ,$=new rJ,W=new rJ,Z=new rJ,K=new rJ){this.planes=[J,Q,$,W,Z,K]}set(J,Q,$,W,Z,K){let H=this.planes;return H[0].copy(J),H[1].copy(Q),H[2].copy($),H[3].copy(W),H[4].copy(Z),H[5].copy(K),this}copy(J){let Q=this.planes;for(let $=0;$<6;$++)Q[$].copy(J.planes[$]);return this}setFromProjectionMatrix(J,Q=2000,$=!1){let W=this.planes,Z=J.elements,K=Z[0],H=Z[1],Y=Z[2],X=Z[3],U=Z[4],q=Z[5],N=Z[6],G=Z[7],D=Z[8],k=Z[9],B=Z[10],E=Z[11],F=Z[12],I=Z[13],A=Z[14],z=Z[15];if(W[0].setComponents(X-K,G-U,E-D,z-F).normalize(),W[1].setComponents(X+K,G+U,E+D,z+F).normalize(),W[2].setComponents(X+H,G+q,E+k,z+I).normalize(),W[3].setComponents(X-H,G-q,E-k,z-I).normalize(),$)W[4].setComponents(Y,N,B,A).normalize(),W[5].setComponents(X-Y,G-N,E-B,z-A).normalize();else if(W[4].setComponents(X-Y,G-N,E-B,z-A).normalize(),Q===2000)W[5].setComponents(X+Y,G+N,E+B,z+A).normalize();else if(Q===2001)W[5].setComponents(Y,N,B,A).normalize();else throw Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+Q);return this}intersectsObject(J){if(J.boundingSphere!==void 0){if(J.boundingSphere===null)J.computeBoundingSphere();h9.copy(J.boundingSphere).applyMatrix4(J.matrixWorld)}else{let Q=J.geometry;if(Q.boundingSphere===null)Q.computeBoundingSphere();h9.copy(Q.boundingSphere).applyMatrix4(J.matrixWorld)}return this.intersectsSphere(h9)}intersectsSprite(J){h9.center.set(0,0,0);let Q=EK.distanceTo(J.center);return h9.radius=0.7071067811865476+Q,h9.applyMatrix4(J.matrixWorld),this.intersectsSphere(h9)}intersectsSphere(J){let Q=this.planes,$=J.center,W=-J.radius;for(let Z=0;Z<6;Z++)if(Q[Z].distanceToPoint($)<W)return!1;return!0}intersectsBox(J){let Q=this.planes;for(let $=0;$<6;$++){let W=Q[$];if(Y7.x=W.normal.x>0?J.max.x:J.min.x,Y7.y=W.normal.y>0?J.max.y:J.min.y,Y7.z=W.normal.z>0?J.max.z:J.min.z,W.distanceToPoint(Y7)<0)return!1}return!0}containsPoint(J){let Q=this.planes;for(let $=0;$<6;$++)if(Q[$].distanceToPoint(J)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}var I$=new UJ;class y7{constructor(){this.coordinateSystem=2000,this._frustums=[],this._count=0}setFromArrayCamera(J){let Q=J.cameras,$=this._frustums;for(let W=0;W<Q.length;W++){let Z=Q[W];if(I$.multiplyMatrices(Z.projectionMatrix,Z.matrixWorldInverse),$[W]===void 0)$[W]=new U8;$[W].setFromProjectionMatrix(I$,Z.coordinateSystem,Z.reversedDepth)}return this._count=Q.length,this}getFrustum(J){return this._frustums[J]}intersectsObject(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsObject(J))return!0;return!1}intersectsSprite(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsSprite(J))return!0;return!1}intersectsSphere(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsSphere(J))return!0;return!1}intersectsBox(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].intersectsBox(J))return!0;return!1}containsPoint(J){let Q=this._frustums;for(let $=0;$<this._count;$++)if(Q[$].containsPoint(J))return!0;return!1}copy(J){this.coordinateSystem=J.coordinateSystem;let Q=this._frustums,$=J._frustums;for(let W=0;W<J._count;W++){if(Q[W]===void 0)Q[W]=new U8;Q[W].copy($[W])}return this._count=J._count,this}clone(){return new y7().copy(this)}}class f8 extends C9{constructor(J){super();this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new d0(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.color.copy(J.color),this.map=J.map,this.linewidth=J.linewidth,this.linecap=J.linecap,this.linejoin=J.linejoin,this.fog=J.fog,this}}var O7=new x,R7=new x,A$=new UJ,z8=new v8,X7=new l9,R6=new x,_$=new x;class CQ extends wJ{constructor(J=new gJ,Q=new f8){super();this.isLine=!0,this.type="Line",this.geometry=J,this.material=Q,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(J,Q){if(super.copy(J,Q),J.morphTargetInfluences!==void 0)this.morphTargetInfluences=J.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(J.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},J.morphTargetDictionary);else this.morphTargetDictionary=void 0;return this.material=Array.isArray(J.material)?J.material.slice():J.material,this.geometry=J.geometry,this}computeLineDistances(){let J=this.geometry;if(J.index===null){let Q=J.attributes.position,$=[0];for(let W=1,Z=Q.count;W<Z;W++)O7.fromBufferAttribute(Q,W-1),R7.fromBufferAttribute(Q,W),$[W]=$[W-1],$[W]+=O7.distanceTo(R7);J.setAttribute("lineDistance",new xJ($,1))}else S0("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(J){return J.intersectsObject(this)}raycast(J,Q){let $=this.geometry,W=this.matrixWorld,Z=J.params.Line.threshold,K=$.drawRange;if($.boundingSphere===null)$.computeBoundingSphere();if(X7.copy($.boundingSphere),X7.applyMatrix4(W),X7.radius+=Z,J.ray.intersectsSphere(X7)===!1)return;A$.copy(W).invert(),z8.copy(J.ray).applyMatrix4(A$);let H=Z/((this.scale.x+this.scale.y+this.scale.z)/3),Y=H*H,X=this.isLineSegments?2:1,U=$.index,N=$.attributes.position;if(U!==null){let G=Math.max(0,K.start),D=Math.min(U.count,K.start+K.count);for(let k=G,B=D-1;k<B;k+=X){let E=U.getX(k),F=U.getX(k+1),I=U7(this,J,z8,Y,E,F,k);if(I)Q.push(I)}if(this.isLineLoop){let k=U.getX(D-1),B=U.getX(G),E=U7(this,J,z8,Y,k,B,D-1);if(E)Q.push(E)}}else{let G=Math.max(0,K.start),D=Math.min(N.count,K.start+K.count);for(let k=G,B=D-1;k<B;k+=X){let E=U7(this,J,z8,Y,k,k+1,k);if(E)Q.push(E)}if(this.isLineLoop){let k=U7(this,J,z8,Y,D-1,G,D-1);if(k)Q.push(k)}}}updateMorphTargets(){let Q=this.geometry.morphAttributes,$=Object.keys(Q);if($.length>0){let W=Q[$[0]];if(W!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let Z=0,K=W.length;Z<K;Z++){let H=W[Z].name||String(Z);this.morphTargetInfluences.push(0),this.morphTargetDictionary[H]=Z}}}}}function U7(J,Q,$,W,Z,K,H){let Y=J.geometry.attributes.position;if(O7.fromBufferAttribute(Y,Z),R7.fromBufferAttribute(Y,K),$.distanceSqToSegment(O7,R7,R6,_$)>W)return;R6.applyMatrix4(J.matrixWorld);let U=Q.ray.origin.distanceTo(R6);if(U<Q.near||U>Q.far)return;return{distance:U,point:_$.clone().applyMatrix4(J.matrixWorld),index:H,face:null,faceIndex:null,barycoord:null,object:J}}var P$=new x,C$=new x;class v7 extends CQ{constructor(J,Q){super(J,Q);this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let J=this.geometry;if(J.index===null){let Q=J.attributes.position,$=[];for(let W=0,Z=Q.count;W<Z;W+=2)P$.fromBufferAttribute(Q,W),C$.fromBufferAttribute(Q,W+1),$[W]=W===0?0:$[W-1],$[W+1]=$[W]+P$.distanceTo(C$);J.setAttribute("lineDistance",new xJ($,1))}else S0("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}}class D8 extends C9{constructor(J){super();this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new d0(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(J)}copy(J){return super.copy(J),this.color.copy(J.color),this.map=J.map,this.alphaMap=J.alphaMap,this.size=J.size,this.sizeAttenuation=J.sizeAttenuation,this.fog=J.fog,this}}var w$=new UJ,M6=new v8,G7=new l9,N7=new x;class h8 extends wJ{constructor(J=new gJ,Q=new D8){super();this.isPoints=!0,this.type="Points",this.geometry=J,this.material=Q,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(J,Q){if(super.copy(J,Q),J.morphTargetInfluences!==void 0)this.morphTargetInfluences=J.morphTargetInfluences.slice();else this.morphTargetInfluences=void 0;if(J.morphTargetDictionary!==void 0)this.morphTargetDictionary=Object.assign({},J.morphTargetDictionary);else this.morphTargetDictionary=void 0;return this.material=Array.isArray(J.material)?J.material.slice():J.material,this.geometry=J.geometry,this}intersectsFrustum(J){return J.intersectsObject(this)}raycast(J,Q){let $=this.geometry,W=this.matrixWorld,Z=J.params.Points.threshold,K=$.drawRange;if($.boundingSphere===null)$.computeBoundingSphere();if(G7.copy($.boundingSphere),G7.applyMatrix4(W),G7.radius+=Z,J.ray.intersectsSphere(G7)===!1)return;w$.copy(W).invert(),M6.copy(J.ray).applyMatrix4(w$);let H=Z/((this.scale.x+this.scale.y+this.scale.z)/3),Y=H*H,X=$.index,q=$.attributes.position;if(X!==null){let N=Math.max(0,K.start),G=Math.min(X.count,K.start+K.count);for(let D=N,k=G;D<k;D++){let B=X.getX(D);N7.fromBufferAttribute(q,B),T$(N7,B,Y,W,J,Q,this)}}else{let N=Math.max(0,K.start),G=Math.min(q.count,K.start+K.count);for(let D=N,k=G;D<k;D++)N7.fromBufferAttribute(q,D),T$(N7,D,Y,W,J,Q,this)}}updateMorphTargets(){let Q=this.geometry.morphAttributes,$=Object.keys(Q);if($.length>0){let W=Q[$[0]];if(W!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let Z=0,K=W.length;Z<K;Z++){let H=W[Z].name||String(Z);this.morphTargetInfluences.push(0),this.morphTargetDictionary[H]=Z}}}}}function T$(J,Q,$,W,Z,K,H){let Y=M6.distanceSqToPoint(J);if(Y<$){let X=new x;M6.closestPointToPoint(J,X),X.applyMatrix4(W);let U=Z.ray.origin.distanceTo(X);if(U<Z.near||U>Z.far)return;K.push({distance:U,distanceToRay:Math.sqrt(Y),point:X,index:Q,face:null,faceIndex:null,barycoord:null,object:H})}}class f7 extends CJ{constructor(J=[],Q=301,$,W,Z,K,H,Y,X,U){super(J,Q,$,W,Z,K,H,Y,X,U);this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(J){this.image=J}}class w9 extends CJ{constructor(J,Q,$=1014,W,Z,K,H=1003,Y=1003,X,U=1026,q=1){if(U!==1026&&U!==1027)throw Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let N={width:J,height:Q,depth:q};super(N,W,Z,K,H,Y,U,$,X);this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(J){return super.copy(J),this.source=new j8(Object.assign({},J.image)),this.compareFunction=J.compareFunction,this}toJSON(J){let Q=super.toJSON(J);return Q.compareFunction=this.compareFunction,Q}}class h7 extends w9{constructor(J,Q=1014,$=301,W,Z,K=1003,H=1003,Y,X=1026){let U={width:J,height:J,depth:1},q=[U,U,U,U,U,U];super(J,J,Q,$,W,Z,K,H,Y,X);this.image=q,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(J){this.image=J}}class b7 extends CJ{constructor(J=null){super();this.sourceTexture=J,this.isExternalTexture=!0}copy(J){return super.copy(J),this.sourceTexture=J.sourceTexture,this}}class O8 extends gJ{constructor(J=1,Q=1,$=1,W=1,Z=1,K=1){super();this.type="BoxGeometry",this.parameters={width:J,height:Q,depth:$,widthSegments:W,heightSegments:Z,depthSegments:K};let H=this;W=Math.floor(W),Z=Math.floor(Z),K=Math.floor(K);let Y=[],X=[],U=[],q=[],N=0,G=0;D("z","y","x",-1,-1,$,Q,J,K,Z,0),D("z","y","x",1,-1,$,Q,-J,K,Z,1),D("x","z","y",1,1,J,$,Q,W,K,2),D("x","z","y",1,-1,J,$,-Q,W,K,3),D("x","y","z",1,-1,J,Q,$,W,Z,4),D("x","y","z",-1,-1,J,Q,-$,W,Z,5),this.setIndex(Y),this.setAttribute("position",new xJ(X,3)),this.setAttribute("normal",new xJ(U,3)),this.setAttribute("uv",new xJ(q,2));function D(k,B,E,F,I,A,z,_,T,O,L){let y=A/T,l=z/O,j=A/2,p=z/2,t=_/2,P=T+1,n=O+1,o=0,h=0,Z0=new x;for(let d=0;d<n;d++){let a=d*l-p;for(let Q0=0;Q0<P;Q0++){let M0=Q0*y-j;Z0[k]=M0*F,Z0[B]=a*I,Z0[E]=t,X.push(Z0.x,Z0.y,Z0.z),Z0[k]=0,Z0[B]=0,Z0[E]=_>0?1:-1,U.push(Z0.x,Z0.y,Z0.z),q.push(Q0/T),q.push(1-d/O),o+=1}}for(let d=0;d<O;d++)for(let a=0;a<T;a++){let Q0=N+a+P*d,M0=N+a+P*(d+1),i=N+(a+1)+P*(d+1),$0=N+(a+1)+P*d;Y.push(Q0,M0,$0),Y.push(M0,i,$0),h+=6}H.addGroup(G,h,L),G+=h,N+=o}}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new O8(J.width,J.height,J.depth,J.widthSegments,J.heightSegments,J.depthSegments)}}class b8 extends gJ{constructor(J=1,Q=1,$=1,W=1){super();this.type="PlaneGeometry",this.parameters={width:J,height:Q,widthSegments:$,heightSegments:W};let Z=J/2,K=Q/2,H=Math.floor($),Y=Math.floor(W),X=H+1,U=Y+1,q=J/H,N=Q/Y,G=[],D=[],k=[],B=[];for(let E=0;E<U;E++){let F=E*N-K;for(let I=0;I<X;I++){let A=I*q-Z;D.push(A,-F,0),k.push(0,0,1),B.push(I/H),B.push(1-E/Y)}}for(let E=0;E<Y;E++)for(let F=0;F<H;F++){let I=F+X*E,A=F+X*(E+1),z=F+1+X*(E+1),_=F+1+X*E;G.push(I,A,_),G.push(A,z,_)}this.setIndex(G),this.setAttribute("position",new xJ(D,3)),this.setAttribute("normal",new xJ(k,3)),this.setAttribute("uv",new xJ(B,2))}copy(J){return super.copy(J),this.parameters=Object.assign({},J.parameters),this}static fromJSON(J){return new b8(J.width,J.height,J.widthSegments,J.heightSegments)}}function d9(J){let Q={};for(let $ in J){Q[$]={};for(let W in J[$]){let Z=J[$][W];if(S$(Z))if(Z.isRenderTargetTexture)S0("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),Q[$][W]=null;else Q[$][W]=Z.clone();else if(Array.isArray(Z))if(S$(Z[0])){let K=[];for(let H=0,Y=Z.length;H<Y;H++)K[H]=Z[H].clone();Q[$][W]=K}else Q[$][W]=Z.slice();else Q[$][W]=Z}}return Q}function TJ(J){let Q={};for(let $=0;$<J.length;$++){let W=d9(J[$]);for(let Z in W)Q[Z]=W[Z]}return Q}function S$(J){return J&&(J.isColor||J.isMatrix3||J.isMatrix4||J.isVector2||J.isVector3||J.isVector4||J.isTexture||J.isQuaternion)}function qK(J){let Q=[];for(let $=0;$<J.length;$++)Q.push(J[$].clone());return Q}function wQ(J){let Q=J.getRenderTarget();if(Q===null)return J.outputColorSpace;if(Q.isXRRenderTarget===!0)return Q.texture.colorSpace;return n0.workingColorSpace}var gW={clone:d9,merge:TJ},FK=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,DK=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class O9 extends C9{constructor(J){super();if(this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=FK,this.fragmentShader=DK,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,J!==void 0)this.setValues(J)}copy(J){return super.copy(J),this.fragmentShader=J.fragmentShader,this.vertexShader=J.vertexShader,this.uniforms=d9(J.uniforms),this.uniformsGroups=qK(J.uniformsGroups),this.defines=Object.assign({},J.defines),this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this.fog=J.fog,this.lights=J.lights,this.clipping=J.clipping,this.extensions=Object.assign({},J.extensions),this.glslVersion=J.glslVersion,this.defaultAttributeValues=Object.assign({},J.defaultAttributeValues),this.index0AttributeName=J.index0AttributeName,this.uniformsNeedUpdate=J.uniformsNeedUpdate,this}toJSON(J){let Q=super.toJSON(J);Q.glslVersion=this.glslVersion,Q.uniforms={};for(let W in this.uniforms){let K=this.uniforms[W].value;if(K&&K.isTexture)Q.uniforms[W]={type:"t",value:K.toJSON(J).uuid};else if(K&&K.isColor)Q.uniforms[W]={type:"c",value:K.getHex()};else if(K&&K.isVector2)Q.uniforms[W]={type:"v2",value:K.toArray()};else if(K&&K.isVector3)Q.uniforms[W]={type:"v3",value:K.toArray()};else if(K&&K.isVector4)Q.uniforms[W]={type:"v4",value:K.toArray()};else if(K&&K.isMatrix3)Q.uniforms[W]={type:"m3",value:K.toArray()};else if(K&&K.isMatrix4)Q.uniforms[W]={type:"m4",value:K.toArray()};else Q.uniforms[W]={value:K}}if(Object.keys(this.defines).length>0)Q.defines=this.defines;Q.vertexShader=this.vertexShader,Q.fragmentShader=this.fragmentShader,Q.lights=this.lights,Q.clipping=this.clipping;let $={};for(let W in this.extensions)if(this.extensions[W]===!0)$[W]=!0;if(Object.keys($).length>0)Q.extensions=$;return Q}fromJSON(J,Q){if(super.fromJSON(J,Q),J.uniforms!==void 0)for(let $ in J.uniforms){let W=J.uniforms[$];switch(this.uniforms[$]={},W.type){case"t":this.uniforms[$].value=Q[W.value]||null;break;case"c":this.uniforms[$].value=new d0().setHex(W.value);break;case"v2":this.uniforms[$].value=new JJ().fromArray(W.value);break;case"v3":this.uniforms[$].value=new x().fromArray(W.value);break;case"v4":this.uniforms[$].value=new EJ().fromArray(W.value);break;case"m3":this.uniforms[$].value=new b0().fromArray(W.value);break;case"m4":this.uniforms[$].value=new UJ().fromArray(W.value);break;default:this.uniforms[$].value=W.value}}if(J.defines!==void 0)this.defines=J.defines;if(J.vertexShader!==void 0)this.vertexShader=J.vertexShader;if(J.fragmentShader!==void 0)this.fragmentShader=J.fragmentShader;if(J.glslVersion!==void 0)this.glslVersion=J.glslVersion;if(J.extensions!==void 0)for(let $ in J.extensions)this.extensions[$]=J.extensions[$];if(J.lights!==void 0)this.lights=J.lights;if(J.clipping!==void 0)this.clipping=J.clipping;return this}}class TQ extends O9{constructor(J){super(J);this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class SQ extends C9{constructor(J){super();this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=3200,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(J)}copy(J){return super.copy(J),this.depthPacking=J.depthPacking,this.map=J.map,this.alphaMap=J.alphaMap,this.displacementMap=J.displacementMap,this.displacementScale=J.displacementScale,this.displacementBias=J.displacementBias,this.wireframe=J.wireframe,this.wireframeLinewidth=J.wireframeLinewidth,this}}class jQ extends C9{constructor(J){super();this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(J)}copy(J){return super.copy(J),this.map=J.map,this.alphaMap=J.alphaMap,this.displacementMap=J.displacementMap,this.displacementScale=J.displacementScale,this.displacementBias=J.displacementBias,this}}function W8(J,Q){if(!J||J.constructor===Q)return J;if(typeof Q.BYTES_PER_ELEMENT==="number")return new Q(J);return Array.prototype.slice.call(J)}function E7(J){return J!==void 0&&J.inTangents!==void 0&&J.outTangents!==void 0}class u9{constructor(J,Q,$,W){this.parameterPositions=J,this._cachedIndex=0,this.resultBuffer=W!==void 0?W:new Q.constructor($),this.sampleValues=Q,this.valueSize=$,this.settings=null,this.DefaultSettings_={}}evaluate(J){let Q=this.parameterPositions,$=this._cachedIndex,W=Q[$],Z=Q[$-1];$:{J:{let K;Q:{W:if(!(J<W)){for(let H=$+2;;){if(W===void 0){if(J<Z)break W;return $=Q.length,this._cachedIndex=$,this.copySampleValue_($-1)}if($===H)break;if(Z=W,W=Q[++$],J<W)break J}K=Q.length;break Q}if(!(J>=Z)){let H=Q[1];if(J<H)$=2,Z=H;for(let Y=$-2;;){if(Z===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if($===Y)break;if(W=Z,Z=Q[--$-1],J>=Z)break J}K=$,$=0;break Q}break $}while($<K){let H=$+K>>>1;if(J<Q[H])K=H;else $=H+1}if(W=Q[$],Z=Q[$-1],Z===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(W===void 0)return $=Q.length,this._cachedIndex=$,this.copySampleValue_($-1)}this._cachedIndex=$,this.intervalChanged_($,Z,W)}return this.interpolate_($,Z,J,W)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(J){let Q=this.resultBuffer,$=this.sampleValues,W=this.valueSize,Z=J*W;for(let K=0;K!==W;++K)Q[K]=$[Z+K];return Q}interpolate_(){throw Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}}class yQ extends u9{constructor(J,Q,$,W){super(J,Q,$,W);this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:2400,endingEnd:2400}}intervalChanged_(J,Q,$){let W=this.parameterPositions,Z=J-2,K=J+1,H=W[Z],Y=W[K];if(H===void 0)switch(this.getSettings_().endingStart){case 2401:Z=J,H=2*Q-$;break;case 2402:Z=W.length-2,H=Q+W[Z]-W[Z+1];break;default:Z=J,H=$}if(Y===void 0)switch(this.getSettings_().endingEnd){case 2401:K=J,Y=2*$-Q;break;case 2402:K=1,Y=$+W[1]-W[0];break;default:K=J-1,Y=Q}let X=($-Q)*0.5,U=this.valueSize;this._weightPrev=X/(Q-H),this._weightNext=X/(Y-$),this._offsetPrev=Z*U,this._offsetNext=K*U}interpolate_(J,Q,$,W){let Z=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=this._offsetPrev,q=this._offsetNext,N=this._weightPrev,G=this._weightNext,D=($-Q)/(W-Q),k=D*D,B=k*D,E=-N*B+2*N*k-N*D,F=(1+N)*B+(-1.5-2*N)*k+(-0.5+N)*D+1,I=(-1-G)*B+(1.5+G)*k+0.5*D,A=G*B-G*k;for(let z=0;z!==H;++z)Z[z]=E*K[U+z]+F*K[X+z]+I*K[Y+z]+A*K[q+z];return Z}}class vQ extends u9{constructor(J,Q,$,W){super(J,Q,$,W)}interpolate_(J,Q,$,W){let Z=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=($-Q)/(W-Q),q=1-U;for(let N=0;N!==H;++N)Z[N]=K[X+N]*q+K[Y+N]*U;return Z}}class fQ extends u9{constructor(J,Q,$,W){super(J,Q,$,W)}interpolate_(J){return this.copySampleValue_(J-1)}}class hQ extends u9{interpolate_(J,Q,$,W){let Z=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=J*H,X=Y-H,U=this.inTangents,q=this.outTangents;if(!U||!q){let D=($-Q)/(W-Q),k=1-D;for(let B=0;B!==H;++B)Z[B]=K[X+B]*k+K[Y+B]*D;return Z}let N=H*2,G=J-1;for(let D=0;D!==H;++D){let k=K[X+D],B=K[Y+D],E=G*N+D*2,F=q[E],I=q[E+1],A=J*N+D*2,z=U[A],_=U[A+1],T=RK($,Q,F,z,W);Z[D]=pW(T,k,I,_,B)}return Z}}function pW(J,Q,$,W,Z){let K=1-J;return K*K*K*Q+3*K*K*J*$+3*K*J*J*W+J*J*J*Z}function OK(J,Q,$,W,Z){let K=1-J;return 3*K*K*($-Q)+6*K*J*(W-$)+3*J*J*(Z-W)}function RK(J,Q,$,W,Z){let K=(J-Q)/(Z-Q);for(let H=0;H<8;H++){let Y=pW(K,Q,$,W,Z)-J;if(Math.abs(Y)<0.0000000001)break;let X=OK(K,Q,$,W,Z);if(Math.abs(X)<0.0000000001)break;K=Math.max(0,Math.min(1,K-Y/X))}return K}class uJ{constructor(J,Q,$,W){if(J===void 0)throw Error("THREE.KeyframeTrack: track name is undefined");if(Q===void 0||Q.length===0)throw Error("THREE.KeyframeTrack: no keyframes in track named "+J);this.name=J,this.times=W8(Q,this.TimeBufferType),this.values=W8($,this.ValueBufferType),this.setInterpolation(W||this.DefaultInterpolation)}static toJSON(J){let Q=J.constructor,$;if(Q.toJSON!==this.toJSON)$=Q.toJSON(J);else{$={name:J.name,times:W8(J.times,Array),values:W8(J.values,Array)};let W=J.getInterpolation();if(W!==J.DefaultInterpolation)$.interpolation=W;if(E7(J.settings))$.settings={inTangents:W8(J.settings.inTangents,Array),outTangents:W8(J.settings.outTangents,Array)}}return $.type=J.ValueTypeName,$}InterpolantFactoryMethodDiscrete(J){return new fQ(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodLinear(J){return new vQ(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodSmooth(J){return new yQ(this.times,this.values,this.getValueSize(),J)}InterpolantFactoryMethodBezier(J){let Q=new hQ(this.times,this.values,this.getValueSize(),J);if(this.settings)Q.inTangents=this.settings.inTangents,Q.outTangents=this.settings.outTangents;return Q}setInterpolation(J){let Q;switch(J){case 2300:Q=this.InterpolantFactoryMethodDiscrete;break;case 2301:Q=this.InterpolantFactoryMethodLinear;break;case 2302:Q=this.InterpolantFactoryMethodSmooth;break;case 2303:Q=this.InterpolantFactoryMethodBezier;break}if(Q===void 0){let $="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(J!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error($);return S0("KeyframeTrack:",$),this}return this.createInterpolant=Q,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return 2300;case this.InterpolantFactoryMethodLinear:return 2301;case this.InterpolantFactoryMethodSmooth:return 2302;case this.InterpolantFactoryMethodBezier:return 2303}}getValueSize(){return this.values.length/this.times.length}shift(J){if(J!==0){let Q=this.times;for(let $=0,W=Q.length;$!==W;++$)Q[$]+=J;if(E7(this.settings))j$(this.settings.inTangents,J),j$(this.settings.outTangents,J)}return this}scale(J){if(J!==1){let Q=this.times;for(let $=0,W=Q.length;$!==W;++$)Q[$]*=J;if(E7(this.settings))y$(this.settings.inTangents,J),y$(this.settings.outTangents,J)}return this}trim(J,Q){let $=this.times,W=$.length,Z=0,K=W-1;while(Z!==W&&$[Z]<J)++Z;while(K!==-1&&$[K]>Q)--K;if(++K,Z!==0||K!==W){if(Z>=K)K=Math.max(K,1),Z=K-1;let H=this.getValueSize();this.times=$.slice(Z,K),this.values=this.values.slice(Z*H,K*H)}return this}validate(){let J=!0,Q=this.getValueSize();if(Q-Math.floor(Q)!==0)v0("KeyframeTrack: Invalid value size in track.",this),J=!1;let $=this.times,W=this.values,Z=$.length;if(Z===0)v0("KeyframeTrack: Track is empty.",this),J=!1;let K=null;for(let H=0;H!==Z;H++){let Y=$[H];if(typeof Y==="number"&&isNaN(Y)){v0("KeyframeTrack: Time is not a valid number.",this,H,Y),J=!1;break}if(K!==null&&K>Y){v0("KeyframeTrack: Out of order keys.",this,H,Y,K),J=!1;break}K=Y}if(W!==void 0){if(cZ(W))for(let H=0,Y=W.length;H!==Y;++H){let X=W[H];if(isNaN(X)){v0("KeyframeTrack: Value is not a valid number.",this,H,X),J=!1;break}}}return J}optimize(){let J=this.times.slice(),Q=this.values.slice(),$=this.getValueSize(),W=this.getInterpolation()===2302,Z=J.length-1,K=1;for(let H=1;H<Z;++H){let Y=!1,X=J[H],U=J[H+1];if(X!==U&&(H!==1||X!==J[0]))if(!W){let q=H*$,N=q-$,G=q+$;for(let D=0;D!==$;++D){let k=Q[q+D];if(k!==Q[N+D]||k!==Q[G+D]){Y=!0;break}}}else Y=!0;if(Y){if(H!==K){J[K]=J[H];let q=H*$,N=K*$;for(let G=0;G!==$;++G)Q[N+G]=Q[q+G]}++K}}if(Z>0){J[K]=J[Z];for(let H=Z*$,Y=K*$,X=0;X!==$;++X)Q[Y+X]=Q[H+X];++K}if(K!==J.length)this.times=J.slice(0,K),this.values=Q.slice(0,K*$);else this.times=J,this.values=Q;return this}clone(){let J=this.times.slice(),Q=this.values.slice(),W=new this.constructor(this.name,J,Q);if(W.createInterpolant=this.createInterpolant,E7(this.settings))W.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()};return W}}function j$(J,Q){for(let $=0,W=J.length;$!==W;$+=2)J[$]+=Q}function y$(J,Q){for(let $=0,W=J.length;$!==W;$+=2)J[$]*=Q}uJ.prototype.ValueTypeName="";uJ.prototype.TimeBufferType=Float32Array;uJ.prototype.ValueBufferType=Float32Array;uJ.prototype.DefaultInterpolation=2301;class c9 extends uJ{constructor(J,Q,$){super(J,Q,$)}}c9.prototype.ValueTypeName="bool";c9.prototype.ValueBufferType=Array;c9.prototype.DefaultInterpolation=2300;c9.prototype.InterpolantFactoryMethodLinear=void 0;c9.prototype.InterpolantFactoryMethodSmooth=void 0;class bQ extends uJ{constructor(J,Q,$,W){super(J,Q,$,W)}}bQ.prototype.ValueTypeName="color";class xQ extends uJ{constructor(J,Q,$,W){super(J,Q,$,W)}}xQ.prototype.ValueTypeName="number";class gQ extends u9{constructor(J,Q,$,W){super(J,Q,$,W)}interpolate_(J,Q,$,W){let Z=this.resultBuffer,K=this.sampleValues,H=this.valueSize,Y=($-Q)/(W-Q),X=J*H;for(let U=X+H;X!==U;X+=4)F9.slerpFlat(Z,0,K,X-H,K,X,Y);return Z}}class x7 extends uJ{constructor(J,Q,$,W){super(J,Q,$,W)}InterpolantFactoryMethodLinear(J){return new gQ(this.times,this.values,this.getValueSize(),J)}}x7.prototype.ValueTypeName="quaternion";x7.prototype.InterpolantFactoryMethodSmooth=void 0;class n9 extends uJ{constructor(J,Q,$){super(J,Q,$)}}n9.prototype.ValueTypeName="string";n9.prototype.ValueBufferType=Array;n9.prototype.DefaultInterpolation=2300;n9.prototype.InterpolantFactoryMethodLinear=void 0;n9.prototype.InterpolantFactoryMethodSmooth=void 0;class pQ extends uJ{constructor(J,Q,$,W){super(J,Q,$,W)}}pQ.prototype.ValueTypeName="vector";class mQ{constructor(J,Q,$){let W=this,Z=!1,K=0,H=0,Y=void 0,X=[];this.onStart=void 0,this.onLoad=J,this.onProgress=Q,this.onError=$,this._abortController=null,this.itemStart=function(U){if(H++,Z===!1){if(W.onStart!==void 0)W.onStart(U,K,H)}Z=!0},this.itemEnd=function(U){if(K++,W.onProgress!==void 0)W.onProgress(U,K,H);if(K===H){if(Z=!1,W.onLoad!==void 0)W.onLoad()}},this.itemError=function(U){if(W.onError!==void 0)W.onError(U)},this.resolveURL=function(U){if(U=U.normalize("NFC"),Y)return Y(U);return U},this.setURLModifier=function(U){return Y=U,this},this.addHandler=function(U,q){return X.push(U,q),this},this.removeHandler=function(U){let q=X.indexOf(U);if(q!==-1)X.splice(q,2);return this},this.getHandler=function(U){for(let q=0,N=X.length;q<N;q+=2){let G=X[q],D=X[q+1];if(G.global)G.lastIndex=0;if(G.test(U))return D}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){if(!this._abortController)this._abortController=new AbortController;return this._abortController}}var mW=new mQ;class lQ{constructor(J){if(this.manager=J!==void 0?J:mW,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(J,Q){let $=this;return new Promise(function(W,Z){$.load(J,W,Q,Z)})}parse(){}setCrossOrigin(J){return this.crossOrigin=J,this}setWithCredentials(J){return this.withCredentials=J,this}setPath(J){return this.path=J,this}setResourcePath(J){return this.resourcePath=J,this}setRequestHeader(J){return this.requestHeader=J,this}setPriority(J){return this.priority=J,this}setCache(J){return this.cache=J,this}abort(){return this}}lQ.DEFAULT_MATERIAL_NAME="__DEFAULT";var q7=new x,F7=new F9,aJ=new x;class g7 extends wJ{constructor(){super();this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new UJ,this.projectionMatrix=new UJ,this.projectionMatrixInverse=new UJ,this.coordinateSystem=2000,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(J,Q){return super.copy(J,Q),this.matrixWorldInverse.copy(J.matrixWorldInverse),this.projectionMatrix.copy(J.projectionMatrix),this.projectionMatrixInverse.copy(J.projectionMatrixInverse),this.coordinateSystem=J.coordinateSystem,this}getWorldDirection(J){return super.getWorldDirection(J).negate()}updateMatrixWorld(J){if(super.updateMatrixWorld(J),this.matrixWorld.decompose(q7,F7,aJ),aJ.x===1&&aJ.y===1&&aJ.z===1)this.matrixWorldInverse.copy(this.matrixWorld).invert();else this.matrixWorldInverse.compose(q7,F7,aJ.set(1,1,1)).invert()}updateWorldMatrix(J,Q,$=!1){if(super.updateWorldMatrix(J,Q,$),this.matrixWorld.decompose(q7,F7,aJ),aJ.x===1&&aJ.y===1&&aJ.z===1)this.matrixWorldInverse.copy(this.matrixWorld).invert();else this.matrixWorldInverse.compose(q7,F7,aJ.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}var B9=new x,v$=new JJ,f$=new JJ;class yJ extends g7{constructor(J=50,Q=1,$=0.1,W=2000){super();this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=J,this.zoom=1,this.near=$,this.far=W,this.focus=10,this.aspect=Q,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(J,Q){return super.copy(J,Q),this.fov=J.fov,this.zoom=J.zoom,this.near=J.near,this.far=J.far,this.focus=J.focus,this.aspect=J.aspect,this.view=J.view===null?null:Object.assign({},J.view),this.filmGauge=J.filmGauge,this.filmOffset=J.filmOffset,this}setFocalLength(J){let Q=0.5*this.getFilmHeight()/J;this.fov=D7*2*Math.atan(Q),this.updateProjectionMatrix()}getFocalLength(){let J=Math.tan(a7*0.5*this.fov);return 0.5*this.getFilmHeight()/J}getEffectiveFOV(){return D7*2*Math.atan(Math.tan(a7*0.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(J,Q,$){B9.set(-1,-1,0.5).applyMatrix4(this.projectionMatrixInverse),Q.set(B9.x,B9.y).multiplyScalar(-J/B9.z),B9.set(1,1,0.5).applyMatrix4(this.projectionMatrixInverse),$.set(B9.x,B9.y).multiplyScalar(-J/B9.z)}getViewSize(J,Q){return this.getViewBounds(J,v$,f$),Q.subVectors(f$,v$)}setViewOffset(J,Q,$,W,Z,K){if(this.aspect=J/Q,this.view===null)this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};this.view.enabled=!0,this.view.fullWidth=J,this.view.fullHeight=Q,this.view.offsetX=$,this.view.offsetY=W,this.view.width=Z,this.view.height=K,this.updateProjectionMatrix()}clearViewOffset(){if(this.view!==null)this.view.enabled=!1;this.updateProjectionMatrix()}updateProjectionMatrix(){let J=this.near,Q=J*Math.tan(a7*0.5*this.fov)/this.zoom,$=2*Q,W=this.aspect*$,Z=-0.5*W,K=this.view;if(this.view!==null&&this.view.enabled){let{fullWidth:Y,fullHeight:X}=K;Z+=K.offsetX*W/Y,Q-=K.offsetY*$/X,W*=K.width/Y,$*=K.height/X}let H=this.filmOffset;if(H!==0)Z+=J*H/this.getFilmWidth();this.projectionMatrix.makePerspective(Z,Z+W,Q,Q-$,J,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(J){let Q=super.toJSON(J);if(Q.object.fov=this.fov,Q.object.zoom=this.zoom,Q.object.near=this.near,Q.object.far=this.far,Q.object.focus=this.focus,Q.object.aspect=this.aspect,this.view!==null)Q.object.view=Object.assign({},this.view);return Q.object.filmGauge=this.filmGauge,Q.object.filmOffset=this.filmOffset,Q}}class dQ extends g7{constructor(J=-1,Q=1,$=1,W=-1,Z=0.1,K=2000){super();this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=J,this.right=Q,this.top=$,this.bottom=W,this.near=Z,this.far=K,this.updateProjectionMatrix()}copy(J,Q){return super.copy(J,Q),this.left=J.left,this.right=J.right,this.top=J.top,this.bottom=J.bottom,this.near=J.near,this.far=J.far,this.zoom=J.zoom,this.view=J.view===null?null:Object.assign({},J.view),this}setViewOffset(J,Q,$,W,Z,K){if(this.view===null)this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};this.view.enabled=!0,this.view.fullWidth=J,this.view.fullHeight=Q,this.view.offsetX=$,this.view.offsetY=W,this.view.width=Z,this.view.height=K,this.updateProjectionMatrix()}clearViewOffset(){if(this.view!==null)this.view.enabled=!1;this.updateProjectionMatrix()}updateProjectionMatrix(){let J=(this.right-this.left)/(2*this.zoom),Q=(this.top-this.bottom)/(2*this.zoom),$=(this.right+this.left)/2,W=(this.top+this.bottom)/2,Z=$-J,K=$+J,H=W+Q,Y=W-Q;if(this.view!==null&&this.view.enabled){let X=(this.right-this.left)/this.view.fullWidth/this.zoom,U=(this.top-this.bottom)/this.view.fullHeight/this.zoom;Z+=X*this.view.offsetX,K=Z+X*this.view.width,H-=U*this.view.offsetY,Y=H-U*this.view.height}this.projectionMatrix.makeOrthographic(Z,K,H,Y,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(J){let Q=super.toJSON(J);if(Q.object.zoom=this.zoom,Q.object.left=this.left,Q.object.right=this.right,Q.object.top=this.top,Q.object.bottom=this.bottom,Q.object.near=this.near,Q.object.far=this.far,this.view!==null)Q.object.view=Object.assign({},this.view);return Q}}var Z8=-90,K8=1;class x8 extends wJ{constructor(J,Q,$){super();this.type="CubeCamera",this.renderTarget=$,this.coordinateSystem=null,this.activeMipmapLevel=0;let W=new yJ(Z8,K8,J,Q);W.layers=this.layers,this.add(W);let Z=new yJ(Z8,K8,J,Q);Z.layers=this.layers,this.add(Z);let K=new yJ(Z8,K8,J,Q);K.layers=this.layers,this.add(K);let H=new yJ(Z8,K8,J,Q);H.layers=this.layers,this.add(H);let Y=new yJ(Z8,K8,J,Q);Y.layers=this.layers,this.add(Y);let X=new yJ(Z8,K8,J,Q);X.layers=this.layers,this.add(X)}updateCoordinateSystem(){let J=this.coordinateSystem,Q=this.children.concat(),[$,W,Z,K,H,Y]=Q;for(let X of Q)this.remove(X);if(J===2000)$.up.set(0,1,0),$.lookAt(1,0,0),W.up.set(0,1,0),W.lookAt(-1,0,0),Z.up.set(0,0,-1),Z.lookAt(0,1,0),K.up.set(0,0,1),K.lookAt(0,-1,0),H.up.set(0,1,0),H.lookAt(0,0,1),Y.up.set(0,1,0),Y.lookAt(0,0,-1);else if(J===2001)$.up.set(0,-1,0),$.lookAt(-1,0,0),W.up.set(0,-1,0),W.lookAt(1,0,0),Z.up.set(0,0,1),Z.lookAt(0,1,0),K.up.set(0,0,-1),K.lookAt(0,-1,0),H.up.set(0,-1,0),H.lookAt(0,0,1),Y.up.set(0,-1,0),Y.lookAt(0,0,-1);else throw Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+J);for(let X of Q)this.add(X),X.updateMatrixWorld()}update(J,Q){if(this.parent===null)this.updateMatrixWorld();let{renderTarget:$,activeMipmapLevel:W}=this;if(this.coordinateSystem!==J.coordinateSystem)this.coordinateSystem=J.coordinateSystem,this.updateCoordinateSystem();let[Z,K,H,Y,X,U]=this.children,q=J.getRenderTarget(),N=J.getActiveCubeFace(),G=J.getActiveMipmapLevel(),D=J.xr.enabled;J.xr.enabled=!1;let k=$.texture.mipmapsAutoUpdate;$.texture.mipmapsAutoUpdate=!1;let B=!1;if(J.isWebGLRenderer===!0)B=J.state.buffers.depth.getReversed();else B=J.reversedDepthBuffer;if(J.setRenderTarget($,0,W),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,Z),J.setRenderTarget($,1,W),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,K),J.setRenderTarget($,2,W),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,H),J.setRenderTarget($,3,W),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,Y),J.setRenderTarget($,4,W),B&&J.autoClear===!1)J.clearDepth();if(J.render(Q,X),$.texture.mipmapsAutoUpdate=k,J.setRenderTarget($,5,W),B&&J.autoClear===!1)J.clearDepth();J.render(Q,U),J.setRenderTarget(q,N,G),J.xr.enabled=D,$.texture.needsPMREMUpdate=!0}}class uQ extends yJ{constructor(J=[]){super();this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=J,this.perCameraFrustumCulled=!1}}var cQ="\\[\\]\\.:\\/",MK=new RegExp("["+cQ+"]","g"),nQ="[^"+cQ+"]",kK="[^"+cQ.replace("\\.","")+"]",LK=/((?:WC+[\/:])*)/.source.replace("WC",nQ),VK=/(WCOD+)?/.source.replace("WCOD",kK),BK=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",nQ),zK=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",nQ),IK=new RegExp("^"+LK+VK+BK+zK+"$"),AK=["material","materials","bones","map"];class lW{constructor(J,Q,$){let W=$||QJ.parseTrackName(Q);this._targetGroup=J,this._bindings=J.subscribe_(Q,W)}getValue(J,Q){this.bind();let $=this._targetGroup.nCachedObjects_,W=this._bindings[$];if(W!==void 0)W.getValue(J,Q)}setValue(J,Q){let $=this._bindings;for(let W=this._targetGroup.nCachedObjects_,Z=$.length;W!==Z;++W)$[W].setValue(J,Q)}bind(){let J=this._bindings;for(let Q=this._targetGroup.nCachedObjects_,$=J.length;Q!==$;++Q)J[Q].bind()}unbind(){let J=this._bindings;for(let Q=this._targetGroup.nCachedObjects_,$=J.length;Q!==$;++Q)J[Q].unbind()}}class QJ{constructor(J,Q,$){this.path=Q,this.parsedPath=$||QJ.parseTrackName(Q),this.node=QJ.findNode(J,this.parsedPath.nodeName),this.rootNode=J,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(J,Q,$){if(!(J&&J.isAnimationObjectGroup))return new QJ(J,Q,$);else return new QJ.Composite(J,Q,$)}static sanitizeNodeName(J){return J.replace(/\s/g,"_").replace(MK,"")}static parseTrackName(J){let Q=IK.exec(J);if(Q===null)throw Error("THREE.PropertyBinding: Cannot parse trackName: "+J);let $={nodeName:Q[2],objectName:Q[3],objectIndex:Q[4],propertyName:Q[5],propertyIndex:Q[6]},W=$.nodeName&&$.nodeName.lastIndexOf(".");if(W!==void 0&&W!==-1){let Z=$.nodeName.substring(W+1);if(AK.indexOf(Z)!==-1)$.nodeName=$.nodeName.substring(0,W),$.objectName=Z}if($.propertyName===null||$.propertyName.length===0)throw Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+J);return $}static findNode(J,Q){if(Q===void 0||Q===""||Q==="."||Q===-1||Q===J.name||Q===J.uuid)return J;if(J.skeleton){let $=J.skeleton.getBoneByName(Q);if($!==void 0)return $}if(J.children){let $=function(Z){for(let K=0;K<Z.length;K++){let H=Z[K];if(H.name===Q||H.uuid===Q)return H;let Y=$(H.children);if(Y)return Y}return null},W=$(J.children);if(W)return W}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(J,Q){J[Q]=this.targetObject[this.propertyName]}_getValue_array(J,Q){let $=this.resolvedProperty;for(let W=0,Z=$.length;W!==Z;++W)J[Q++]=$[W]}_getValue_arrayElement(J,Q){J[Q]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(J,Q){this.resolvedProperty.toArray(J,Q)}_setValue_direct(J,Q){this.targetObject[this.propertyName]=J[Q]}_setValue_direct_setNeedsUpdate(J,Q){this.targetObject[this.propertyName]=J[Q],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(J,Q){this.targetObject[this.propertyName]=J[Q],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(J,Q){let $=this.resolvedProperty;for(let W=0,Z=$.length;W!==Z;++W)$[W]=J[Q++]}_setValue_array_setNeedsUpdate(J,Q){let $=this.resolvedProperty;for(let W=0,Z=$.length;W!==Z;++W)$[W]=J[Q++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(J,Q){let $=this.resolvedProperty;for(let W=0,Z=$.length;W!==Z;++W)$[W]=J[Q++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q]}_setValue_arrayElement_setNeedsUpdate(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(J,Q){this.resolvedProperty[this.propertyIndex]=J[Q],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(J,Q){this.resolvedProperty.fromArray(J,Q)}_setValue_fromArray_setNeedsUpdate(J,Q){this.resolvedProperty.fromArray(J,Q),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(J,Q){this.resolvedProperty.fromArray(J,Q),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(J,Q){this.bind(),this.getValue(J,Q)}_setValue_unbound(J,Q){this.bind(),this.setValue(J,Q)}bind(){let J=this.node,Q=this.parsedPath,$=Q.objectName,W=Q.propertyName,Z=Q.propertyIndex;if(!J)J=QJ.findNode(this.rootNode,Q.nodeName),this.node=J;if(this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!J){S0("PropertyBinding: No target node found for track: "+this.path+".");return}if($){let X=Q.objectIndex;switch($){case"materials":if(!J.material){v0("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!J.material.materials){v0("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}J=J.material.materials;break;case"bones":if(!J.skeleton){v0("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}J=J.skeleton.bones;for(let U=0;U<J.length;U++)if(J[U].name===X){X=U;break}break;case"map":if("map"in J){J=J.map;break}if(!J.material){v0("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!J.material.map){v0("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}J=J.material.map;break;default:if(J[$]===void 0){v0("PropertyBinding: Can not bind to objectName of node undefined.",this);return}J=J[$]}if(X!==void 0){if(J[X]===void 0){v0("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,J);return}J=J[X]}}let K=J[W];if(K===void 0){let X=Q.nodeName;v0("PropertyBinding: Trying to update property for track: "+X+"."+W+" but it wasn't found.",J);return}let H=this.Versioning.None;if(this.targetObject=J,J.isMaterial===!0)H=this.Versioning.NeedsUpdate;else if(J.isObject3D===!0)H=this.Versioning.MatrixWorldNeedsUpdate;let Y=this.BindingType.Direct;if(Z!==void 0){if(W==="morphTargetInfluences"){if(!J.geometry){v0("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!J.geometry.morphAttributes){v0("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}if(J.morphTargetDictionary[Z]!==void 0)Z=J.morphTargetDictionary[Z]}Y=this.BindingType.ArrayElement,this.resolvedProperty=K,this.propertyIndex=Z}else if(K.fromArray!==void 0&&K.toArray!==void 0)Y=this.BindingType.HasFromToArray,this.resolvedProperty=K;else if(Array.isArray(K))Y=this.BindingType.EntireArray,this.resolvedProperty=K;else this.propertyName=W;this.getValue=this.GetterByBindingType[Y],this.setValue=this.SetterByBindingTypeAndVersioning[Y][H]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}}QJ.Composite=lW;QJ.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};QJ.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};QJ.prototype.GetterByBindingType=[QJ.prototype._getValue_direct,QJ.prototype._getValue_array,QJ.prototype._getValue_arrayElement,QJ.prototype._getValue_toArray];QJ.prototype.SetterByBindingTypeAndVersioning=[[QJ.prototype._setValue_direct,QJ.prototype._setValue_direct_setNeedsUpdate,QJ.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[QJ.prototype._setValue_array,QJ.prototype._setValue_array_setNeedsUpdate,QJ.prototype._setValue_array_setMatrixWorldNeedsUpdate],[QJ.prototype._setValue_arrayElement,QJ.prototype._setValue_arrayElement_setNeedsUpdate,QJ.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[QJ.prototype._setValue_fromArray,QJ.prototype._setValue_fromArray_setNeedsUpdate,QJ.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var DG=new Float32Array(1);class p7{constructor(J=!0){this.autoStart=J,this.startTime=0,this.oldTime=0,this.elapsedTime=0,this.running=!1,S0("Clock: This module has been deprecated. Please use THREE.Timer instead.")}start(){this.startTime=performance.now(),this.oldTime=this.startTime,this.elapsedTime=0,this.running=!0}stop(){this.getElapsedTime(),this.running=!1,this.autoStart=!1}getElapsedTime(){return this.getDelta(),this.elapsedTime}getDelta(){let J=0;if(this.autoStart&&!this.running)return this.start(),0;if(this.running){let Q=performance.now();J=(Q-this.oldTime)/1000,this.oldTime=Q,this.elapsedTime+=J}return J}}class dW{static{this.prototype.isMatrix2=!0}constructor(J,Q,$,W){if(this.elements=[1,0,0,1],J!==void 0)this.set(J,Q,$,W)}identity(){return this.set(1,0,0,1),this}fromArray(J,Q=0){for(let $=0;$<4;$++)this.elements[$]=J[$+Q];return this}set(J,Q,$,W){let Z=this.elements;return Z[0]=J,Z[2]=Q,Z[1]=$,Z[3]=W,this}}function sQ(J,Q,$,W){let Z=_K(W);switch($){case 1021:return J*Q;case 1028:return J*Q/Z.components*Z.byteLength;case 1029:return J*Q/Z.components*Z.byteLength;case 1030:return J*Q*2/Z.components*Z.byteLength;case 1031:return J*Q*2/Z.components*Z.byteLength;case 1022:return J*Q*3/Z.components*Z.byteLength;case 1023:return J*Q*4/Z.components*Z.byteLength;case 1033:return J*Q*4/Z.components*Z.byteLength;case 33776:case 33777:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*8;case 33778:case 33779:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 35841:case 35843:return Math.max(J,16)*Math.max(Q,8)/4;case 35840:case 35842:return Math.max(J,8)*Math.max(Q,8)/2;case 36196:case 37492:case 37488:case 37489:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*8;case 37496:case 37490:case 37491:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 37808:return Math.floor((J+3)/4)*Math.floor((Q+3)/4)*16;case 37809:return Math.floor((J+4)/5)*Math.floor((Q+3)/4)*16;case 37810:return Math.floor((J+4)/5)*Math.floor((Q+4)/5)*16;case 37811:return Math.floor((J+5)/6)*Math.floor((Q+4)/5)*16;case 37812:return Math.floor((J+5)/6)*Math.floor((Q+5)/6)*16;case 37813:return Math.floor((J+7)/8)*Math.floor((Q+4)/5)*16;case 37814:return Math.floor((J+7)/8)*Math.floor((Q+5)/6)*16;case 37815:return Math.floor((J+7)/8)*Math.floor((Q+7)/8)*16;case 37816:return Math.floor((J+9)/10)*Math.floor((Q+4)/5)*16;case 37817:return Math.floor((J+9)/10)*Math.floor((Q+5)/6)*16;case 37818:return Math.floor((J+9)/10)*Math.floor((Q+7)/8)*16;case 37819:return Math.floor((J+9)/10)*Math.floor((Q+9)/10)*16;case 37820:return Math.floor((J+11)/12)*Math.floor((Q+9)/10)*16;case 37821:return Math.floor((J+11)/12)*Math.floor((Q+11)/12)*16;case 36492:case 36494:case 36495:return Math.ceil(J/4)*Math.ceil(Q/4)*16;case 36283:case 36284:return Math.ceil(J/4)*Math.ceil(Q/4)*8;case 36285:case 36286:return Math.ceil(J/4)*Math.ceil(Q/4)*16}throw Error(`Unable to determine texture byte length for ${$} format.`)}function _K(J){switch(J){case 1009:case 1010:return{byteLength:1,components:1};case 1012:case 1011:case 1016:return{byteLength:2,components:1};case 1017:case 1018:return{byteLength:2,components:4};case 1014:case 1013:case 1015:return{byteLength:4,components:1};case 35902:case 35899:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${J}.`)}if(typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));if(typeof window<"u")if(window.__THREE__)S0("WARNING: Multiple instances of Three.js being imported.");else window.__THREE__="187";function NZ(){let J=null,Q=!1,$=null,W=null;function Z(K,H){W=J.requestAnimationFrame(Z),$(K,H)}return{start:function(){if(Q===!0)return;if($===null)return;if(J===null)return;W=J.requestAnimationFrame(Z),Q=!0},stop:function(){if(J!==null)J.cancelAnimationFrame(W);Q=!1},setAnimationLoop:function(K){$=K},setContext:function(K){J=K}}}function PK(J){let Q=new WeakMap;function $(Y,X){let{array:U,usage:q}=Y,N=U.byteLength,G=J.createBuffer();J.bindBuffer(X,G),J.bufferData(X,U,q),Y.onUploadCallback();let D;if(U instanceof Float32Array)D=J.FLOAT;else if(typeof Float16Array<"u"&&U instanceof Float16Array)D=J.HALF_FLOAT;else if(U instanceof Uint16Array)if(Y.isFloat16BufferAttribute)D=J.HALF_FLOAT;else D=J.UNSIGNED_SHORT;else if(U instanceof Int16Array)D=J.SHORT;else if(U instanceof Uint32Array)D=J.UNSIGNED_INT;else if(U instanceof Int32Array)D=J.INT;else if(U instanceof Int8Array)D=J.BYTE;else if(U instanceof Uint8Array)D=J.UNSIGNED_BYTE;else if(U instanceof Uint8ClampedArray)D=J.UNSIGNED_BYTE;else throw Error("THREE.WebGLAttributes: Unsupported buffer data format: "+U);return{buffer:G,type:D,bytesPerElement:U.BYTES_PER_ELEMENT,version:Y.version,size:N}}function W(Y,X,U){let{array:q,updateRanges:N}=X;if(J.bindBuffer(U,Y),N.length===0)J.bufferSubData(U,0,q);else{N.sort((D,k)=>D.start-k.start);let G=0;for(let D=1;D<N.length;D++){let k=N[G],B=N[D];if(B.start<=k.start+k.count+1)k.count=Math.max(k.count,B.start+B.count-k.start);else++G,N[G]=B}N.length=G+1;for(let D=0,k=N.length;D<k;D++){let B=N[D];J.bufferSubData(U,B.start*q.BYTES_PER_ELEMENT,q,B.start,B.count)}X.clearUpdateRanges()}X.onUploadCallback()}function Z(Y){if(Y.isInterleavedBufferAttribute)Y=Y.data;return Q.get(Y)}function K(Y){if(Y.isInterleavedBufferAttribute)Y=Y.data;let X=Q.get(Y);if(X)J.deleteBuffer(X.buffer),Q.delete(Y)}function H(Y,X){if(Y.isInterleavedBufferAttribute)Y=Y.data;if(Y.isGLBufferAttribute){let q=Q.get(Y);if(!q||q.version<Y.version)Q.set(Y,{buffer:Y.buffer,type:Y.type,bytesPerElement:Y.elementSize,version:Y.version});return}let U=Q.get(Y);if(U===void 0)Q.set(Y,$(Y,X));else if(U.version<Y.version){if(U.size!==Y.array.byteLength)throw Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");W(U.buffer,Y,X),U.version=Y.version}}return{get:Z,remove:K,update:H}}var CK=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,wK=`#ifdef USE_ALPHAHASH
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
#endif`,TK=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,SK=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,jK=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,yK=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,vK=`#ifdef USE_AOMAP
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
#endif`,fK=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,hK=`#ifdef USE_BATCHING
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
#endif`,bK=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,xK=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,gK=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,pK=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,mK=`#ifdef USE_IRIDESCENCE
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
#endif`,lK=`#ifdef USE_BUMPMAP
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
#endif`,dK=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,uK=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,cK=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,nK=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,sK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,iK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,oK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,aK=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,rK=`#define PI 3.141592653589793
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
} // validated`,tK=`vec3 transformedNormal = objectNormal;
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
#endif`,eK=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,JH=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,QH=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,$H=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,WH="gl_FragColor = linearToOutputTexel( gl_FragColor );",ZH=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,KH=`#ifdef USE_ENVMAP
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
#endif`,HH=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,YH=`#ifdef USE_ENVMAP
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
#endif`,XH=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,UH=`#ifdef USE_ENVMAP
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
#endif`,GH=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,NH=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,EH=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,qH=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,FH=`#ifdef USE_GRADIENTMAP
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
}`,DH=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,OH=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,RH=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,MH=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,kH=`#ifdef USE_ENVMAP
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
#endif`,LH=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,VH=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,BH=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,zH=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,IH=`PhysicalMaterial material;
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
#endif`,AH=`uniform sampler2D dfgLUT;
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
}`,_H=`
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
#endif`,PH=`#if defined( RE_IndirectDiffuse )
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
#endif`,CH=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,wH=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,TH=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,SH=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,jH=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,yH=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,vH=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,fH=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,hH=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,bH=`#if defined( USE_POINTS_UV )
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
#endif`,xH=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,gH=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,pH=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,mH=`#if defined( USE_MORPHCOLORS )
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
#endif`,lH=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,dH=`#ifdef USE_MORPHTARGETS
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
#endif`,uH=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,cH=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,nH=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,sH=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,iH=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,oH=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,aH=`#ifdef USE_NORMALMAP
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
#endif`,rH=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,tH=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,eH=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,JY=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,QY=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,$Y=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,WY=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,ZY=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,KY=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,HY=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,YY=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,XY=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,UY=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,GY=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,NY=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,EY=`float getShadowMask() {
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
}`,qY=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,FY=`#ifdef USE_SKINNING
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
#endif`,DY=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,OY=`#ifdef USE_SKINNING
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
#endif`,RY=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,MY=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,kY=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,LY=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,VY=`#ifdef USE_TRANSMISSION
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
#endif`,BY=`#ifdef USE_TRANSMISSION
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
#endif`,zY=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,IY=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,AY=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,_Y=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,PY=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,CY=`uniform sampler2D t2D;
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
}`,wY=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,TY=`uniform float backgroundBlurriness;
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
}`,SY=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,jY=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,yY=`#include <common>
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
}`,vY=`#if DEPTH_PACKING == 3200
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
}`,fY=`#define DISTANCE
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
}`,hY=`#define DISTANCE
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
}`,bY=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,xY=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,gY=`uniform float scale;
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
}`,pY=`uniform vec3 diffuse;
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
}`,mY=`#include <common>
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
}`,lY=`uniform vec3 diffuse;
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
}`,dY=`#define LAMBERT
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
}`,uY=`#define LAMBERT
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
}`,cY=`#define MATCAP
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
}`,nY=`#define MATCAP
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
}`,sY=`#define NORMAL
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
}`,iY=`#define NORMAL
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
}`,oY=`#define PHONG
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
}`,aY=`#define PHONG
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
}`,rY=`#define STANDARD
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
}`,tY=`#define STANDARD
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
}`,eY=`#define TOON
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
}`,JX=`#define TOON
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
}`,QX=`uniform float size;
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
}`,$X=`uniform vec3 diffuse;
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
}`,WX=`#include <common>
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
}`,ZX=`uniform vec3 color;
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
}`,KX=`uniform float rotation;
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
}`,HX=`uniform vec3 diffuse;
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
}`,m0={alphahash_fragment:CK,alphahash_pars_fragment:wK,alphamap_fragment:TK,alphamap_pars_fragment:SK,alphatest_fragment:jK,alphatest_pars_fragment:yK,aomap_fragment:vK,aomap_pars_fragment:fK,batching_pars_vertex:hK,batching_vertex:bK,begin_vertex:xK,beginnormal_vertex:gK,bsdfs:pK,iridescence_fragment:mK,bumpmap_pars_fragment:lK,clipping_planes_fragment:dK,clipping_planes_pars_fragment:uK,clipping_planes_pars_vertex:cK,clipping_planes_vertex:nK,color_fragment:sK,color_pars_fragment:iK,color_pars_vertex:oK,color_vertex:aK,common:rK,defaultnormal_vertex:tK,displacementmap_pars_vertex:eK,displacementmap_vertex:JH,emissivemap_fragment:QH,emissivemap_pars_fragment:$H,colorspace_fragment:WH,colorspace_pars_fragment:ZH,envmap_fragment:KH,envmap_common_pars_fragment:HH,envmap_pars_fragment:YH,envmap_pars_vertex:XH,envmap_physical_pars_fragment:kH,envmap_vertex:UH,fog_vertex:GH,fog_pars_vertex:NH,fog_fragment:EH,fog_pars_fragment:qH,gradientmap_pars_fragment:FH,lightmap_pars_fragment:DH,lights_lambert_fragment:OH,lights_lambert_pars_fragment:RH,lights_pars_begin:MH,lights_toon_fragment:LH,lights_toon_pars_fragment:VH,lights_phong_fragment:BH,lights_phong_pars_fragment:zH,lights_physical_fragment:IH,lights_physical_pars_fragment:AH,lights_fragment_begin:_H,lights_fragment_maps:PH,lights_fragment_end:CH,lightprobes_pars_fragment:wH,logdepthbuf_fragment:TH,logdepthbuf_pars_fragment:SH,logdepthbuf_pars_vertex:jH,logdepthbuf_vertex:yH,map_fragment:vH,map_pars_fragment:fH,map_particle_fragment:hH,map_particle_pars_fragment:bH,metalnessmap_fragment:xH,metalnessmap_pars_fragment:gH,morphinstance_vertex:pH,morphcolor_vertex:mH,morphnormal_vertex:lH,morphtarget_pars_vertex:dH,morphtarget_vertex:uH,normal_fragment_begin:cH,normal_fragment_maps:nH,normal_pars_fragment:sH,normal_pars_vertex:iH,normal_vertex:oH,normalmap_pars_fragment:aH,clearcoat_normal_fragment_begin:rH,clearcoat_normal_fragment_maps:tH,clearcoat_pars_fragment:eH,iridescence_pars_fragment:JY,opaque_fragment:QY,packing:$Y,premultiplied_alpha_fragment:WY,project_vertex:ZY,dithering_fragment:KY,dithering_pars_fragment:HY,roughnessmap_fragment:YY,roughnessmap_pars_fragment:XY,shadowmap_pars_fragment:UY,shadowmap_pars_vertex:GY,shadowmap_vertex:NY,shadowmask_pars_fragment:EY,skinbase_vertex:qY,skinning_pars_vertex:FY,skinning_vertex:DY,skinnormal_vertex:OY,specularmap_fragment:RY,specularmap_pars_fragment:MY,tonemapping_fragment:kY,tonemapping_pars_fragment:LY,transmission_fragment:VY,transmission_pars_fragment:BY,uv_pars_fragment:zY,uv_pars_vertex:IY,uv_vertex:AY,worldpos_vertex:_Y,background_vert:PY,background_frag:CY,backgroundCube_vert:wY,backgroundCube_frag:TY,cube_vert:SY,cube_frag:jY,depth_vert:yY,depth_frag:vY,distance_vert:fY,distance_frag:hY,equirect_vert:bY,equirect_frag:xY,linedashed_vert:gY,linedashed_frag:pY,meshbasic_vert:mY,meshbasic_frag:lY,meshlambert_vert:dY,meshlambert_frag:uY,meshmatcap_vert:cY,meshmatcap_frag:nY,meshnormal_vert:sY,meshnormal_frag:iY,meshphong_vert:oY,meshphong_frag:aY,meshphysical_vert:rY,meshphysical_frag:tY,meshtoon_vert:eY,meshtoon_frag:JX,points_vert:QX,points_frag:$X,shadow_vert:WX,shadow_frag:ZX,sprite_vert:KX,sprite_frag:HX},q0={common:{diffuse:{value:new d0(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new b0},alphaMap:{value:null},alphaMapTransform:{value:new b0},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new b0}},envmap:{envMap:{value:null},envMapRotation:{value:new b0},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:0.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new b0}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new b0}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new b0},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new b0},normalScale:{value:new JJ(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new b0},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new b0}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new b0}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new b0}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:0.00025},fogNear:{value:1},fogFar:{value:2000},fogColor:{value:new d0(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new d0(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new b0},alphaTest:{value:0},uvTransform:{value:new b0}},sprite:{diffuse:{value:new d0(16777215)},opacity:{value:1},center:{value:new JJ(0.5,0.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new b0},alphaMap:{value:null},alphaMapTransform:{value:new b0},alphaTest:{value:0}}},$9={basic:{uniforms:TJ([q0.common,q0.specularmap,q0.envmap,q0.aomap,q0.lightmap,q0.fog]),vertexShader:m0.meshbasic_vert,fragmentShader:m0.meshbasic_frag},lambert:{uniforms:TJ([q0.common,q0.specularmap,q0.envmap,q0.aomap,q0.lightmap,q0.emissivemap,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.fog,q0.lights,{emissive:{value:new d0(0)},envMapIntensity:{value:1}}]),vertexShader:m0.meshlambert_vert,fragmentShader:m0.meshlambert_frag},phong:{uniforms:TJ([q0.common,q0.specularmap,q0.envmap,q0.aomap,q0.lightmap,q0.emissivemap,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.fog,q0.lights,{emissive:{value:new d0(0)},specular:{value:new d0(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:m0.meshphong_vert,fragmentShader:m0.meshphong_frag},standard:{uniforms:TJ([q0.common,q0.envmap,q0.aomap,q0.lightmap,q0.emissivemap,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.roughnessmap,q0.metalnessmap,q0.fog,q0.lights,{emissive:{value:new d0(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:m0.meshphysical_vert,fragmentShader:m0.meshphysical_frag},toon:{uniforms:TJ([q0.common,q0.aomap,q0.lightmap,q0.emissivemap,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.gradientmap,q0.fog,q0.lights,{emissive:{value:new d0(0)}}]),vertexShader:m0.meshtoon_vert,fragmentShader:m0.meshtoon_frag},matcap:{uniforms:TJ([q0.common,q0.bumpmap,q0.normalmap,q0.displacementmap,q0.fog,{matcap:{value:null}}]),vertexShader:m0.meshmatcap_vert,fragmentShader:m0.meshmatcap_frag},points:{uniforms:TJ([q0.points,q0.fog]),vertexShader:m0.points_vert,fragmentShader:m0.points_frag},dashed:{uniforms:TJ([q0.common,q0.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:m0.linedashed_vert,fragmentShader:m0.linedashed_frag},depth:{uniforms:TJ([q0.common,q0.displacementmap]),vertexShader:m0.depth_vert,fragmentShader:m0.depth_frag},normal:{uniforms:TJ([q0.common,q0.bumpmap,q0.normalmap,q0.displacementmap,{opacity:{value:1}}]),vertexShader:m0.meshnormal_vert,fragmentShader:m0.meshnormal_frag},sprite:{uniforms:TJ([q0.sprite,q0.fog]),vertexShader:m0.sprite_vert,fragmentShader:m0.sprite_frag},background:{uniforms:{uvTransform:{value:new b0},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:m0.background_vert,fragmentShader:m0.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new b0}},vertexShader:m0.backgroundCube_vert,fragmentShader:m0.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:m0.cube_vert,fragmentShader:m0.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:m0.equirect_vert,fragmentShader:m0.equirect_frag},distance:{uniforms:TJ([q0.common,q0.displacementmap,{referencePosition:{value:new x},nearDistance:{value:1},farDistance:{value:1000}}]),vertexShader:m0.distance_vert,fragmentShader:m0.distance_frag},shadow:{uniforms:TJ([q0.lights,q0.fog,{color:{value:new d0(0)},opacity:{value:1}}]),vertexShader:m0.shadow_vert,fragmentShader:m0.shadow_frag}};$9.physical={uniforms:TJ([$9.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new b0},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new b0},clearcoatNormalScale:{value:new JJ(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new b0},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new b0},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new b0},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new b0},sheen:{value:0},sheenColor:{value:new d0(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new b0},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new b0},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new b0},transmissionSamplerSize:{value:new JJ},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new b0},attenuationDistance:{value:0},attenuationColor:{value:new d0(0)},specularColor:{value:new d0(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new b0},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new b0},anisotropyVector:{value:new JJ},anisotropyMap:{value:null},anisotropyMapTransform:{value:new b0}}]),vertexShader:m0.meshphysical_vert,fragmentShader:m0.meshphysical_frag};var m7={r:0,b:0,g:0},YX=new UJ,EZ=new b0;EZ.set(-1,0,0,0,1,0,0,0,1);function XX(J,Q,$,W,Z,K){let H=new d0(0),Y=Z===!0?0:1,X,U,q=null,N=0,G=null;function D(I){let A=I.isScene===!0?I.background:null;if(A&&A.isTexture){let z=I.backgroundBlurriness>0;A=Q.get(A,z)}return A}function k(I){let A=!1,z=D(I);if(z===null)E(H,Y);else if(z&&z.isColor)E(z,1),A=!0;let _=J.xr.getEnvironmentBlendMode();if(_==="additive")$.buffers.color.setClear(0,0,0,1,K);else if(_==="alpha-blend")$.buffers.color.setClear(0,0,0,0,K);if(J.autoClear||A)$.buffers.depth.setTest(!0),$.buffers.depth.setMask(!0),$.buffers.color.setMask(!0),J.clear(J.autoClearColor,J.autoClearDepth,J.autoClearStencil)}function B(I,A){let z=D(A);if(z&&z.isCubeTexture){if(U===void 0)U=new D9(new O8(1,1,1),new O9({name:"BackgroundCubeMaterial",uniforms:d9($9.backgroundCube.uniforms),vertexShader:$9.backgroundCube.vertexShader,fragmentShader:$9.backgroundCube.fragmentShader,side:vJ,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),U.geometry.deleteAttribute("normal"),U.geometry.deleteAttribute("uv"),U.onBeforeRender=function(_,T,O){this.matrixWorld.copyPosition(O.matrixWorld)},Object.defineProperty(U.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),W.update(U);if(U.material.uniforms.envMap.value=z,U.material.uniforms.backgroundBlurriness.value=A.backgroundBlurriness,U.material.uniforms.backgroundIntensity.value=A.backgroundIntensity,U.material.uniforms.backgroundRotation.value.setFromMatrix4(YX.makeRotationFromEuler(A.backgroundRotation)).transpose(),z.isRenderTargetTexture===!1)U.material.uniforms.backgroundRotation.value.premultiply(EZ);if(U.material.toneMapped=n0.getTransfer(z.colorSpace)!==HJ,q!==z||N!==z.version||G!==J.toneMapping)U.material.needsUpdate=!0,q=z,N=z.version,G=J.toneMapping;U.layers.enableAll(),I.unshift(U,U.geometry,U.material,0,0,null)}else if(z&&z.isTexture){if(X===void 0)X=new D9(new b8(2,2),new O9({name:"BackgroundMaterial",uniforms:d9($9.background.uniforms),vertexShader:$9.background.vertexShader,fragmentShader:$9.background.fragmentShader,side:N8,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),X.geometry.deleteAttribute("normal"),Object.defineProperty(X.material,"map",{get:function(){return this.uniforms.t2D.value}}),W.update(X);if(X.material.uniforms.t2D.value=z,X.material.uniforms.backgroundIntensity.value=A.backgroundIntensity,X.material.toneMapped=n0.getTransfer(z.colorSpace)!==HJ,z.matrixAutoUpdate===!0)z.updateMatrix();if(X.material.uniforms.uvTransform.value.copy(z.matrix),q!==z||N!==z.version||G!==J.toneMapping)X.material.needsUpdate=!0,q=z,N=z.version,G=J.toneMapping;X.layers.enableAll(),I.unshift(X,X.geometry,X.material,0,0,null)}}function E(I,A){I.getRGB(m7,wQ(J)),$.buffers.color.setClear(m7.r,m7.g,m7.b,A,K)}function F(){if(U!==void 0)U.geometry.dispose(),U.material.dispose(),U=void 0;if(X!==void 0)X.geometry.dispose(),X.material.dispose(),X=void 0}return{getClearColor:function(){return H},setClearColor:function(I,A=1){H.set(I),Y=A,E(H,Y)},getClearAlpha:function(){return Y},setClearAlpha:function(I){Y=I,E(H,Y)},render:k,addToRenderList:B,dispose:F}}function UX(J,Q){let $=J.getParameter(J.MAX_VERTEX_ATTRIBS),W={},Z=G(null),K=Z,H=!1;function Y(j,p,t,P,n){let o=!1,h=N(j,P,t,p);if(K!==h)K=h,U(K.object);if(o=D(j,P,t,n),o)k(j,P,t,n);if(n!==null)Q.update(n,J.ELEMENT_ARRAY_BUFFER);if(o||H){if(H=!1,z(j,p,t,P),n!==null)J.bindBuffer(J.ELEMENT_ARRAY_BUFFER,Q.get(n).buffer)}}function X(){return J.createVertexArray()}function U(j){return J.bindVertexArray(j)}function q(j){return J.deleteVertexArray(j)}function N(j,p,t,P){let n=P.wireframe===!0,o=W[p.id];if(o===void 0)o={},W[p.id]=o;let h=j.isInstancedMesh===!0?j.id:0,Z0=o[h];if(Z0===void 0)Z0={},o[h]=Z0;let d=Z0[t.id];if(d===void 0)d={},Z0[t.id]=d;let a=d[n];if(a===void 0)a=G(X()),d[n]=a;return a}function G(j){let p=[],t=[],P=[];for(let n=0;n<$;n++)p[n]=0,t[n]=0,P[n]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:p,enabledAttributes:t,attributeDivisors:P,object:j,attributes:{},index:null}}function D(j,p,t,P){let n=K.attributes,o=p.attributes,h=0,Z0=t.getAttributes();for(let d in Z0)if(Z0[d].location>=0){let Q0=n[d],M0=o[d];if(M0===void 0){if(d==="instanceMatrix"&&j.instanceMatrix)M0=j.instanceMatrix;if(d==="instanceColor"&&j.instanceColor)M0=j.instanceColor}if(Q0===void 0)return!0;if(Q0.attribute!==M0)return!0;if(M0&&Q0.data!==M0.data)return!0;h++}if(K.attributesNum!==h)return!0;if(K.index!==P)return!0;return!1}function k(j,p,t,P){let n={},o=p.attributes,h=0,Z0=t.getAttributes();for(let d in Z0)if(Z0[d].location>=0){let Q0=o[d];if(Q0===void 0){if(d==="instanceMatrix"&&j.instanceMatrix)Q0=j.instanceMatrix;if(d==="instanceColor"&&j.instanceColor)Q0=j.instanceColor}let M0={};if(M0.attribute=Q0,Q0&&Q0.data)M0.data=Q0.data;n[d]=M0,h++}K.attributes=n,K.attributesNum=h,K.index=P}function B(){let j=K.newAttributes;for(let p=0,t=j.length;p<t;p++)j[p]=0}function E(j){F(j,0)}function F(j,p){let{newAttributes:t,enabledAttributes:P,attributeDivisors:n}=K;if(t[j]=1,P[j]===0)J.enableVertexAttribArray(j),P[j]=1;if(n[j]!==p)J.vertexAttribDivisor(j,p),n[j]=p}function I(){let{newAttributes:j,enabledAttributes:p}=K;for(let t=0,P=p.length;t<P;t++)if(p[t]!==j[t])J.disableVertexAttribArray(t),p[t]=0}function A(j,p,t,P,n,o,h){if(h===!0)J.vertexAttribIPointer(j,p,t,n,o);else J.vertexAttribPointer(j,p,t,P,n,o)}function z(j,p,t,P){B();let n=P.attributes,o=t.getAttributes(),h=p.defaultAttributeValues;for(let Z0 in o){let d=o[Z0];if(d.location>=0){let a=n[Z0];if(a===void 0){if(Z0==="instanceMatrix"&&j.instanceMatrix)a=j.instanceMatrix;if(Z0==="instanceColor"&&j.instanceColor)a=j.instanceColor}if(a!==void 0){let{normalized:Q0,itemSize:M0}=a,i=Q.get(a);if(i===void 0)continue;let{buffer:$0,type:k0,bytesPerElement:A0}=i,P0=k0===J.INT||k0===J.UNSIGNED_INT||a.gpuType===S6;if(a.isInterleavedBufferAttribute){let R0=a.data,a0=R0.isInterleavedBuffer===!0?R0.stride:R0.itemSize,g0=a.offset;if(R0.isInstancedInterleavedBuffer||R0.isInstancedBufferAttribute){for(let f0=0;f0<d.locationSize;f0++)F(d.location+f0,R0.meshPerAttribute);if(j.isInstancedMesh!==!0&&P._maxInstanceCount===void 0)P._maxInstanceCount=R0.meshPerAttribute*R0.count}else for(let f0=0;f0<d.locationSize;f0++)E(d.location+f0);J.bindBuffer(J.ARRAY_BUFFER,$0);for(let f0=0;f0<d.locationSize;f0++)A(d.location+f0,M0/d.locationSize,k0,Q0,a0*A0,(g0+M0/d.locationSize*f0)*A0,P0)}else{if(a.isInstancedBufferAttribute){for(let R0=0;R0<d.locationSize;R0++)F(d.location+R0,a.meshPerAttribute);if(j.isInstancedMesh!==!0&&P._maxInstanceCount===void 0)P._maxInstanceCount=a.meshPerAttribute*a.count}else for(let R0=0;R0<d.locationSize;R0++)E(d.location+R0);J.bindBuffer(J.ARRAY_BUFFER,$0);for(let R0=0;R0<d.locationSize;R0++)A(d.location+R0,M0/d.locationSize,k0,Q0,M0*A0,M0/d.locationSize*R0*A0,P0)}}else if(h!==void 0){let Q0=h[Z0];if(Q0!==void 0)switch(Q0.length){case 2:J.vertexAttrib2fv(d.location,Q0);break;case 3:J.vertexAttrib3fv(d.location,Q0);break;case 4:J.vertexAttrib4fv(d.location,Q0);break;default:J.vertexAttrib1fv(d.location,Q0)}}}}I()}function _(){y();for(let j in W){let p=W[j];for(let t in p){let P=p[t];for(let n in P){let o=P[n];for(let h in o)q(o[h].object),delete o[h];delete P[n]}}delete W[j]}}function T(j){if(W[j.id]===void 0)return;let p=W[j.id];for(let t in p){let P=p[t];for(let n in P){let o=P[n];for(let h in o)q(o[h].object),delete o[h];delete P[n]}}delete W[j.id]}function O(j){for(let p in W){let t=W[p];for(let P in t){let n=t[P];if(n[j.id]===void 0)continue;let o=n[j.id];for(let h in o)q(o[h].object),delete o[h];delete n[j.id]}}}function L(j){for(let p in W){let t=W[p],P=j.isInstancedMesh===!0?j.id:0,n=t[P];if(n===void 0)continue;for(let o in n){let h=n[o];for(let Z0 in h)q(h[Z0].object),delete h[Z0];delete n[o]}if(delete t[P],Object.keys(t).length===0)delete W[p]}}function y(){if(l(),H=!0,K===Z)return;K=Z,U(K.object)}function l(){Z.geometry=null,Z.program=null,Z.wireframe=!1}return{setup:Y,reset:y,resetDefaultState:l,dispose:_,releaseStatesOfGeometry:T,releaseStatesOfObject:L,releaseStatesOfProgram:O,initAttributes:B,enableAttribute:E,disableUnusedAttributes:I}}function GX(J,Q,$){let W;function Z(X){W=X}function K(X,U){J.drawArrays(W,X,U),$.update(U,W,1)}function H(X,U,q){if(q===0)return;J.drawArraysInstanced(W,X,U,q),$.update(U,W,q)}function Y(X,U,q){if(q===0)return;Q.get("WEBGL_multi_draw").multiDrawArraysWEBGL(W,X,0,U,0,q);let G=0;for(let D=0;D<q;D++)G+=U[D];$.update(G,W,1)}this.setMode=Z,this.render=K,this.renderInstances=H,this.renderMultiDraw=Y}function NX(J,Q,$,W){let Z;function K(){if(Z!==void 0)return Z;if(Q.has("EXT_texture_filter_anisotropic")===!0){let O=Q.get("EXT_texture_filter_anisotropic");Z=J.getParameter(O.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else Z=0;return Z}function H(O){if(O!==E9&&W.convert(O)!==J.getParameter(J.IMPLEMENTATION_COLOR_READ_FORMAT))return!1;return!0}function Y(O){let L=O===J9&&(Q.has("EXT_color_buffer_half_float")||Q.has("EXT_color_buffer_float"));if(O!==oJ&&O!==N9&&!L&&W.convert(O)!==J.getParameter(J.IMPLEMENTATION_COLOR_READ_TYPE))return!1;return!0}function X(O){if(O==="highp"){if(J.getShaderPrecisionFormat(J.VERTEX_SHADER,J.HIGH_FLOAT).precision>0&&J.getShaderPrecisionFormat(J.FRAGMENT_SHADER,J.HIGH_FLOAT).precision>0)return"highp";O="mediump"}if(O==="mediump"){if(J.getShaderPrecisionFormat(J.VERTEX_SHADER,J.MEDIUM_FLOAT).precision>0&&J.getShaderPrecisionFormat(J.FRAGMENT_SHADER,J.MEDIUM_FLOAT).precision>0)return"mediump"}return"lowp"}let U=$.precision!==void 0?$.precision:"highp",q=X(U);if(q!==U)S0("WebGLRenderer:",U,"not supported, using",q,"instead."),U=q;let N=$.reversedDepthBuffer===!0&&Q.has("EXT_clip_control"),G=$.logarithmicDepthBuffer===!0&&N===!1;if($.reversedDepthBuffer===!0&&N===!1)S0("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.");if($.logarithmicDepthBuffer===!0&&N===!0)S0("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let D=J.getParameter(J.MAX_TEXTURE_IMAGE_UNITS),k=J.getParameter(J.MAX_VERTEX_TEXTURE_IMAGE_UNITS),B=J.getParameter(J.MAX_TEXTURE_SIZE),E=J.getParameter(J.MAX_CUBE_MAP_TEXTURE_SIZE),F=J.getParameter(J.MAX_VERTEX_ATTRIBS),I=J.getParameter(J.MAX_VERTEX_UNIFORM_VECTORS),A=J.getParameter(J.MAX_VARYING_VECTORS),z=J.getParameter(J.MAX_FRAGMENT_UNIFORM_VECTORS),_=J.getParameter(J.MAX_SAMPLES),T=J.getParameter(J.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:K,getMaxPrecision:X,textureFormatReadable:H,textureTypeReadable:Y,precision:U,logarithmicDepthBuffer:G,reversedDepthBuffer:N,maxTextures:D,maxVertexTextures:k,maxTextureSize:B,maxCubemapSize:E,maxAttributes:F,maxVertexUniforms:I,maxVaryings:A,maxFragmentUniforms:z,maxSamples:_,samples:T}}function EX(J){let Q=this,$=null,W=0,Z=!1,K=!1,H=new rJ,Y=new b0,X={value:null,needsUpdate:!1};this.uniform=X,this.numPlanes=0,this.numIntersection=0,this.init=function(N,G){let D=N.length!==0||G||W!==0||Z;return Z=G,W=N.length,D},this.beginShadows=function(){K=!0,q(null)},this.endShadows=function(){K=!1},this.setGlobalState=function(N,G){$=q(N,G,0)},this.setState=function(N,G,D){let{clippingPlanes:k,clipIntersection:B,clipShadows:E}=N,F=J.get(N);if(!Z||k===null||k.length===0||K&&!E)if(K)q(null);else U();else{let I=K?0:W,A=I*4,z=F.clippingState||null;X.value=z,z=q(k,G,A,D);for(let _=0;_!==A;++_)z[_]=$[_];F.clippingState=z,this.numIntersection=B?this.numPlanes:0,this.numPlanes+=I}};function U(){if(X.value!==$)X.value=$,X.needsUpdate=W>0;Q.numPlanes=W,Q.numIntersection=0}function q(N,G,D,k){let B=N!==null?N.length:0,E=null;if(B!==0){if(E=X.value,k!==!0||E===null){let F=D+B*4,I=G.matrixWorldInverse;if(Y.getNormalMatrix(I),E===null||E.length<F)E=new Float32Array(F);for(let A=0,z=D;A!==B;++A,z+=4)H.copy(N[A]).applyMatrix4(I,Y),H.normal.toArray(E,z),E[z+3]=H.constant}X.value=E,X.needsUpdate=!0}return Q.numPlanes=B,Q.numIntersection=0,E}}class u7 extends dJ{constructor(J=1,Q={}){super(J,J,Q);this.isWebGLCubeRenderTarget=!0;let $={width:J,height:J,depth:1},W=[$,$,$,$,$,$];this.texture=new f7(W),this._setTextureOptions(Q),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(J,Q){this.texture.type=Q.type,this.texture.colorSpace=Q.colorSpace,this.texture.generateMipmaps=Q.generateMipmaps,this.texture.minFilter=Q.minFilter,this.texture.magFilter=Q.magFilter;let $={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},W=new O8(5,5,5),Z=new O9({name:"CubemapFromEquirect",uniforms:d9($.uniforms),vertexShader:$.vertexShader,fragmentShader:$.fragmentShader,side:vJ,blending:b9});Z.uniforms.tEquirect.value=Q;let K=new D9(W,Z),H=Q.minFilter;if(Q.minFilter===A9)Q.minFilter=lJ;return new x8(1,10,this).update(J,K),Q.minFilter=H,K.geometry.dispose(),K.material.dispose(),this}clear(J,Q=!0,$=!0,W=!0){let Z=J.getRenderTarget();for(let K=0;K<6;K++)J.setRenderTarget(this,K),J.clear(Q,$,W);J.setRenderTarget(Z)}}var uW=256,qX=3,FX=20,qZ=256,FZ=16,DX=3,OX=new x,RX=new d0;class d7{constructor(J){this._renderer=J,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new x8(1,10,null),this._boxMesh=new D9(new O8(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(J,Q=0,$=0.1,W=100,Z={}){let{size:K=256,position:H=OX}=Z,Y=this._renderer;this._setSize(K);let X=this._allocateTarget(),U=this._getSourceTarget(!0);if(Q>0)U.texture.mipmapsAutoUpdate=!1;let{autoClear:q,autoClearColor:N,autoClearDepth:G,autoClearStencil:D}=Y,k=J.background;if(Y.autoClear=!0,Y.autoClearColor=!0,Y.autoClearDepth=!0,Y.autoClearStencil=!0,k===null)J.background=Y.getClearColor(RX);let B=new x8($,W,U);if(B.position.copy(H),B.update(Y,J),Y.autoClear=q,Y.autoClearColor=N,Y.autoClearDepth=G,Y.autoClearStencil=D,J.background=k,Q>0)U.texture.mipmapsAutoUpdate=!0,this._blur(X,Q);return this._applyPMREM(X),X}fromEquirectangular(J,Q=null){return this._fromTexture(J,Q)}fromCubemap(J,Q=null){return this._fromTexture(J,Q)}compileCubemapShader(){if(this._cubemapMaterial===null)this._cubemapMaterial=sW(),this._compileMaterial(this._cubemapMaterial)}compileEquirectangularShader(){if(this._equirectMaterial===null)this._equirectMaterial=nW(),this._compileMaterial(this._equirectMaterial)}dispose(){if(this._sourceTarget!==null)this._sourceTarget.dispose();if(this._cubemapMaterial!==null)this._cubemapMaterial.dispose();if(this._equirectMaterial!==null)this._equirectMaterial.dispose();if(this._blurMaterial!==null)this._blurMaterial.dispose();if(this._ggxMaterial!==null)this._ggxMaterial.dispose();if(this._integrationMaterial!==null)this._integrationMaterial.dispose();this._boxMesh.geometry.dispose()}static lodToRoughness(J,Q){return Q>0?1-Math.sqrt(1-J/Q):0}_setSize(J){this._cubeSize=Math.max(uW,bW(J))}_fromTexture(J,Q){if(J.mapping===C8||J.mapping===q8)this._setSize(J.image.length===0?uW:J.image[0].width||J.image[0].image.width);else this._setSize(J.image.width/4);let $=Q||this._allocateTarget();return this._textureToCubemap(J),this._applyPMREM($),$}_allocateTarget(){let J=this._cubeSize,Q=cW(J,!1,!1),$=Math.log2(J)-qX;for(let W=0;W<=$;W++)Q.texture.mipmaps.push({width:J>>W,height:J>>W});return Q.texture.name="PMREM",Q.texture.isPMREMTexture=!0,Q}_getSourceTarget(J=!1){let Q=this._cubeSize,$=this._sourceTarget;if($===null||$.width!==Q||J&&$.depthBuffer===!1){if($!==null)$.dispose();this._sourceTarget=cW(Q,!0,J)}return this._sourceTarget}_compileMaterial(J){this._boxMesh.material=J,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(J,Q,$){let W=this._boxMesh,Z=this._cubeCamera;W.material=$,Z.renderTarget=J,Z.activeMipmapLevel=Q;let K=J.width>>Q;J.viewport.set(0,0,K,K),Z.update(this._renderer,W),J.viewport.set(0,0,J.width,J.height)}_textureToCubemap(J){let Q;if(J.mapping===C8||J.mapping===q8){if(this._cubemapMaterial===null)this._cubemapMaterial=sW();Q=this._cubemapMaterial,Q.uniforms.flipEnvMap.value=J.isRenderTargetTexture===!1?-1:1}else{if(this._equirectMaterial===null)this._equirectMaterial=nW();Q=this._equirectMaterial}Q.uniforms.envMap.value=J,this._renderCube(this._getSourceTarget(),0,Q)}_applyPMREM(J){if(this._ggxMaterial===null)this._ggxMaterial=MX(),this._integrationMaterial=kX();let Q=this._cubeSize,$=J.texture.mipmaps.length-1,W=this._ggxMaterial.uniforms;W.envMap.value=this._sourceTarget.texture;let Z=this._integrationMaterial.uniforms;Z.envMap.value=this._sourceTarget.texture,Z.sourceLod.value=Math.log2(Q/FZ);for(let K=0;K<=$;K++){let H=d7.lodToRoughness(K,$);if(K>$-DX)Z.roughness.value=H,this._renderCube(J,K,this._integrationMaterial);else{let Y=H>0?Math.log2(Q)+0.5*Math.log2(6/(qZ*Math.pow(H,4)))+0.5:0;W.roughness.value=H,W.lodBias.value=Y,this._renderCube(J,K,this._ggxMaterial)}}}_blur(J,Q){if(this._blurMaterial===null)this._blurMaterial=LX();let $=this._blurMaterial,W=$.uniforms,Z=this._sourceTarget;W.sigma.value=Math.min(Q,Math.PI)/Math.SQRT2,W.envMap.value=Z.texture,this._renderCube(J,0,$),W.envMap.value=J.texture,this._renderCube(Z,0,$)}}function cW(J,Q,$){return new u7(J,{minFilter:A9,generateMipmaps:Q,type:J9,colorSpace:FQ,depthBuffer:$})}function l8(J,Q,$){return new O9({name:J,uniforms:Q,vertexShader:m0.cube_vert,fragmentShader:$,side:vJ,blending:b9,depthTest:!1,depthWrite:!1})}function MX(){return l8("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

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
	`)}function kX(){return l8("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:FZ}},`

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
	`)}function LX(){return l8("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${FX}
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
	`)}function VX(J){let Q=new WeakMap,$=new WeakMap,W=null;function Z(G,D=!1){if(G===null||G===void 0)return null;if(D)return H(G);return K(G)}function K(G){if(G&&G.isTexture){let D=G.mapping;if(D===M7||D===k7)if(Q.has(G)){let k=Q.get(G).texture;return Y(k,G.mapping)}else{let k=G.image;if(k&&k.height>0){let B=new u7(k.height);return B.fromEquirectangularTexture(J,G),Q.set(G,B),G.addEventListener("dispose",U),Y(B.texture,G.mapping)}else return null}}return G}function H(G){if(G&&G.isTexture&&G.isPMREMTexture!==!0){let D=G.mapping,k=D===M7||D===k7,B=D===C8||D===q8;if(k||B){let E=$.get(G),F=E!==void 0?E.texture.pmremVersion:0;if(G.isRenderTargetTexture&&G.pmremVersion!==F){if(W===null)W=new d7(J);return E=k?W.fromEquirectangular(G,E):W.fromCubemap(G,E),E.texture.pmremVersion=G.pmremVersion,$.set(G,E),E.texture}else if(E!==void 0)return E.texture;else{let I=G.image;if(k&&I&&I.height>0||B&&I&&X(I)){if(W===null)W=new d7(J);return E=k?W.fromEquirectangular(G):W.fromCubemap(G),E.texture.pmremVersion=G.pmremVersion,$.set(G,E),G.addEventListener("dispose",q),E.texture}else return null}}}return G}function Y(G,D){if(D===M7)G.mapping=C8;else if(D===k7)G.mapping=q8;return G}function X(G){let D=0,k=6;for(let B=0;B<k;B++)if(G[B]!==void 0)D++;return D===k}function U(G){let D=G.target;D.removeEventListener("dispose",U);let k=Q.get(D);if(k!==void 0)Q.delete(D),k.dispose()}function q(G){let D=G.target;D.removeEventListener("dispose",q);let k=$.get(D);if(k!==void 0)$.delete(D),k.dispose()}function N(){if(Q=new WeakMap,$=new WeakMap,W!==null)W.dispose(),W=null}return{get:Z,dispose:N}}function BX(J){let Q={};function $(W){if(Q[W]!==void 0)return Q[W];let Z=J.getExtension(W);return Q[W]=Z,Z}return{has:function(W){return $(W)!==null},init:function(){$("EXT_color_buffer_float"),$("WEBGL_clip_cull_distance"),$("OES_texture_float_linear"),$("EXT_color_buffer_half_float"),$("WEBGL_multisampled_render_to_texture"),$("WEBGL_render_shared_exponent")},get:function(W){let Z=$(W);if(Z===null)I8("WebGLRenderer: "+W+" extension not supported.");return Z}}}function zX(J,Q,$,W){let Z={},K=new WeakMap,H=new FinalizationRegistry((k)=>delete Z[k]);function Y(k){X(k.target)}function X(k){if(k.index!==null)Q.remove(k.index);for(let E in k.attributes)Q.remove(k.attributes[E]);k.removeEventListener("dispose",Y),delete Z[k.id],H.unregister(k);let B=K.get(k);if(B)Q.remove(B),K.delete(k);if(W.releaseStatesOfGeometry(k),k.isInstancedBufferGeometry===!0)delete k._maxInstanceCount;$.memory.geometries--}function U(k,B){if(Z[B.id]!==void 0)return B;return B.addEventListener("dispose",Y),Z[B.id]=new WeakRef(B),H.register(B,B.id,B),$.memory.geometries++,B}function q(k){let B=k.attributes;for(let E in B)Q.update(B[E],J.ARRAY_BUFFER)}function N(k){let B=k.index,E=k.attributes.position,F=0;if(E===void 0)return;let I=B!==null?B.array.length:E.array.length/3-1,z=new(E.count>=65535?j7:S7)(Math.ceil(I/3)*6,1),_=z.array;if(B!==null){let O=B.array;F=B.version;for(let L=0,y=0;L<I;L+=3){let l=O[L+0],j=O[L+1],p=O[L+2];_[y++]=l,_[y++]=j,_[y++]=j,_[y++]=p,_[y++]=p,_[y++]=l}}else{F=E.version;for(let O=0,L=0;O<I;O+=3){let y=O+0,l=O+1,j=O+2;_[L++]=y,_[L++]=l,_[L++]=l,_[L++]=j,_[L++]=j,_[L++]=y}}z.version=F;let T=K.get(k);if(T)Q.remove(T);K.set(k,z)}function G(k){let B=K.get(k);if(B){let E=k.index;if(E!==null){if(B.version<E.version)N(k)}}else N(k);return K.get(k)}function D(){for(let k in Z){let B=Z[k].deref();if(B!==void 0)X(B)}}return{get:U,update:q,getWireframeAttribute:G,dispose:D}}function IX(J,Q,$){let W;function Z(N){W=N}let K,H;function Y(N){K=N.type,H=N.bytesPerElement}function X(N,G){J.drawElements(W,G,K,N*H),$.update(G,W,1)}function U(N,G,D){if(D===0)return;J.drawElementsInstanced(W,G,K,N*H,D),$.update(G,W,D)}function q(N,G,D){if(D===0)return;Q.get("WEBGL_multi_draw").multiDrawElementsWEBGL(W,G,0,K,N,0,D);let B=0;for(let E=0;E<D;E++)B+=G[E];$.update(B,W,1)}this.setMode=Z,this.setIndex=Y,this.render=X,this.renderInstances=U,this.renderMultiDraw=q}function AX(J){let Q={geometries:0,textures:0},$={frame:0,calls:0,triangles:0,points:0,lines:0};function W(K,H,Y){switch($.calls++,H){case J.TRIANGLES:$.triangles+=Y*(K/3);break;case J.LINES:$.lines+=Y*(K/2);break;case J.LINE_STRIP:$.lines+=Y*(K-1);break;case J.LINE_LOOP:$.lines+=Y*K;break;case J.POINTS:$.points+=Y*K;break;default:v0("WebGLInfo: Unknown draw mode:",H);break}}function Z(){$.calls=0,$.triangles=0,$.points=0,$.lines=0}return{memory:Q,render:$,programs:null,autoReset:!0,reset:Z,update:W}}function _X(J,Q,$){let W=new WeakMap,Z=new EJ;function K(H,Y,X){let U=H.morphTargetInfluences,q=Y.morphAttributes.position||Y.morphAttributes.normal||Y.morphAttributes.color,N=q!==void 0?q.length:0,G=W.get(Y);if(G===void 0||G.count!==N){let y=function(){O.dispose(),W.delete(Y),Y.removeEventListener("dispose",y)};if(G!==void 0)G.texture.dispose();let D=Y.morphAttributes.position!==void 0,k=Y.morphAttributes.normal!==void 0,B=Y.morphAttributes.color!==void 0,E=Y.morphAttributes.position||[],F=Y.morphAttributes.normal||[],I=Y.morphAttributes.color||[],A=0;if(D===!0)A=1;if(k===!0)A=2;if(B===!0)A=3;let z=Y.attributes.position.count*A,_=1;if(z>Q.maxTextureSize)_=Math.ceil(z/Q.maxTextureSize),z=Q.maxTextureSize;let T=new Float32Array(z*_*4*N),O=new C7(T,z,_,N);O.type=N9,O.needsUpdate=!0;let L=A*4;for(let l=0;l<N;l++){let j=E[l],p=F[l],t=I[l],P=z*_*4*l;for(let n=0;n<j.count;n++){let o=n*L;if(D===!0)Z.fromBufferAttribute(j,n),T[P+o+0]=Z.x,T[P+o+1]=Z.y,T[P+o+2]=Z.z,T[P+o+3]=0;if(k===!0)Z.fromBufferAttribute(p,n),T[P+o+4]=Z.x,T[P+o+5]=Z.y,T[P+o+6]=Z.z,T[P+o+7]=0;if(B===!0)Z.fromBufferAttribute(t,n),T[P+o+8]=Z.x,T[P+o+9]=Z.y,T[P+o+10]=Z.z,T[P+o+11]=t.itemSize===4?Z.w:1}}G={count:N,texture:O,size:new JJ(z,_)},W.set(Y,G),Y.addEventListener("dispose",y)}if(H.isInstancedMesh===!0&&H.morphTexture!==null)X.getUniforms().setValue(J,"morphTexture",H.morphTexture,$);else{let D=0;for(let B=0;B<U.length;B++)D+=U[B];let k=Y.morphTargetsRelative?1:1-D;X.getUniforms().setValue(J,"morphTargetBaseInfluence",k),X.getUniforms().setValue(J,"morphTargetInfluences",U)}X.getUniforms().setValue(J,"morphTargetsTexture",G.texture,$),X.getUniforms().setValue(J,"morphTargetsTextureSize",G.size)}return{update:K}}function PX(J,Q,$,W,Z){let K=new WeakMap;function H(U){let q=Z.render.frame,N=U.geometry,G=Q.get(U,N);if(K.get(G)!==q)Q.update(G),K.set(G,q);if(U.isInstancedMesh){if(U.hasEventListener("dispose",X)===!1)U.addEventListener("dispose",X);if(K.get(U)!==q){if($.update(U.instanceMatrix,J.ARRAY_BUFFER),U.instanceColor!==null)$.update(U.instanceColor,J.ARRAY_BUFFER);K.set(U,q)}}if(U.isSkinnedMesh){let D=U.skeleton;if(K.get(D)!==q)D.update(),K.set(D,q)}return G}function Y(){K=new WeakMap}function X(U){let q=U.target;if(q.removeEventListener("dispose",X),W.releaseStatesOfObject(q),$.remove(q.instanceMatrix),q.instanceColor!==null)$.remove(q.instanceColor)}return{update:H,dispose:Y}}var CX={[I6]:"LINEAR_TONE_MAPPING",[A6]:"REINHARD_TONE_MAPPING",[_6]:"CINEON_TONE_MAPPING",[P6]:"ACES_FILMIC_TONE_MAPPING",[w6]:"AGX_TONE_MAPPING",[T6]:"NEUTRAL_TONE_MAPPING",[C6]:"CUSTOM_TONE_MAPPING"};function wX(J,Q,$,W,Z,K){let H=new dJ(Q,$,{type:J,depthBuffer:Z,stencilBuffer:K,samples:W?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),Y=null,X=null,U=null,q=new gJ;q.setAttribute("position",new xJ([-1,3,0,-1,-1,0,3,-1,0],3)),q.setAttribute("uv",new xJ([0,2,0,0,2,0],2));let N=new TQ({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),G=new D9(q,N),D=new dQ(-1,1,1,-1,0,1),k=null,B=null,E=!1,F,I=null,A=[],z=!1;this.setSize=function(_,T){if(H.setSize(_,T),Y!==null)Y.setSize(_,T);if(X!==null)X.setSize(_,T);for(let O=0;O<A.length;O++){let L=A[O];if(L.setSize)L.setSize(_,T)}},this.setEffects=function(_){A=_,z=A.length>0&&A[0].isRenderPass===!0;let{width:T,height:O}=H;if(A.length>0&&Y===null)Y=new dJ(T,O,{type:J9,depthBuffer:!1,stencilBuffer:!1}),X=new dJ(T,O,{type:J9,depthBuffer:!1,stencilBuffer:!1});let L=Z===!0&&A.some((y)=>y.needsDepthTexture===!0);if(L!==(H.depthTexture!==null)){if(L===!0&&U===null){if(U=new w9(T,O),K===!0)U.format=P9,U.type=x9}H.dispose(),H.depthTexture=L?U:null,H.resolveDepthBuffer=L,H.storeMultisampledDepthBuffer=L}for(let y=0;y<A.length;y++){let l=A[y];if(l.setSize)l.setSize(T,O);if(L&&l.needsDepthTexture===!0&&l.setDepthTexture)l.setDepthTexture(U)}},this.begin=function(_,T){if(E)return!1;if(_.toneMapping===eJ&&A.length===0)return!1;if(I=T,T!==null){let{width:O,height:L}=T;if(H.width!==O||H.height!==L)this.setSize(O,L)}if(z===!1)_.setRenderTarget(H);return F=_.toneMapping,_.toneMapping=eJ,!0},this.hasRenderPass=function(){return z},this.end=function(_,T){_.toneMapping=F,E=!0;let O=H,L=Y;for(let y=0;y<A.length;y++){let l=A[y];if(l.enabled===!1)continue;if(l.render(_,L,O,T),l.needsSwap!==!1)O=L,L=L===Y?X:Y}if(k!==_.outputColorSpace||B!==_.toneMapping){if(k=_.outputColorSpace,B=_.toneMapping,N.defines={},n0.getTransfer(k)===HJ)N.defines.SRGB_TRANSFER="";let y=CX[B];if(y)N.defines[y]="";N.needsUpdate=!0}N.uniforms.tDiffuse.value=O.texture,_.setRenderTarget(I),_.render(G,D),I=null,E=!1},this.isCompositing=function(){return E},this.dispose=function(){if(H.dispose(),Y!==null)Y.dispose();if(X!==null)X.dispose();q.dispose(),N.dispose()}}var DZ=new CJ,OZ=new w9(1,1),RZ=new h7(1),MZ=new C7,kZ=new AQ,LZ=new f7,iW=[],oW=[],aW=new Float32Array(16),rW=new Float32Array(9),tW=new Float32Array(4);function R8(J,Q,$){let W=J[0];if(W<=0||W>0)return J;let Z=Q*$,K=iW[Z];if(K===void 0)K=new Float32Array(Z),iW[Z]=K;if(Q!==0){W.toArray(K,0);for(let H=1,Y=0;H!==Q;++H)Y+=$,J[H].toArray(K,Y)}return K}function RJ(J,Q){if(J.length!==Q.length)return!1;for(let $=0,W=J.length;$<W;$++)if(J[$]!==Q[$])return!1;return!0}function MJ(J,Q){for(let $=0,W=Q.length;$<W;$++)J[$]=Q[$]}function c7(J,Q){let $=oW[Q];if($===void 0)$=new Int32Array(Q),oW[Q]=$;for(let W=0;W!==Q;++W)$[W]=J.allocateTextureUnit();return $}function TX(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1f(this.addr,Q),$[0]=Q}function SX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2f(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(RJ($,Q))return;J.uniform2fv(this.addr,Q),MJ($,Q)}}function jX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3f(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else if(Q.r!==void 0){if($[0]!==Q.r||$[1]!==Q.g||$[2]!==Q.b)J.uniform3f(this.addr,Q.r,Q.g,Q.b),$[0]=Q.r,$[1]=Q.g,$[2]=Q.b}else{if(RJ($,Q))return;J.uniform3fv(this.addr,Q),MJ($,Q)}}function yX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4f(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(RJ($,Q))return;J.uniform4fv(this.addr,Q),MJ($,Q)}}function vX(J,Q){let $=this.cache,W=Q.elements;if(W===void 0){if(RJ($,Q))return;J.uniformMatrix2fv(this.addr,!1,Q),MJ($,Q)}else{if(RJ($,W))return;tW.set(W),J.uniformMatrix2fv(this.addr,!1,tW),MJ($,W)}}function fX(J,Q){let $=this.cache,W=Q.elements;if(W===void 0){if(RJ($,Q))return;J.uniformMatrix3fv(this.addr,!1,Q),MJ($,Q)}else{if(RJ($,W))return;rW.set(W),J.uniformMatrix3fv(this.addr,!1,rW),MJ($,W)}}function hX(J,Q){let $=this.cache,W=Q.elements;if(W===void 0){if(RJ($,Q))return;J.uniformMatrix4fv(this.addr,!1,Q),MJ($,Q)}else{if(RJ($,W))return;aW.set(W),J.uniformMatrix4fv(this.addr,!1,aW),MJ($,W)}}function bX(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1i(this.addr,Q),$[0]=Q}function xX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2i(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(RJ($,Q))return;J.uniform2iv(this.addr,Q),MJ($,Q)}}function gX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3i(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else{if(RJ($,Q))return;J.uniform3iv(this.addr,Q),MJ($,Q)}}function pX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4i(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(RJ($,Q))return;J.uniform4iv(this.addr,Q),MJ($,Q)}}function mX(J,Q){let $=this.cache;if($[0]===Q)return;J.uniform1ui(this.addr,Q),$[0]=Q}function lX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y)J.uniform2ui(this.addr,Q.x,Q.y),$[0]=Q.x,$[1]=Q.y}else{if(RJ($,Q))return;J.uniform2uiv(this.addr,Q),MJ($,Q)}}function dX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z)J.uniform3ui(this.addr,Q.x,Q.y,Q.z),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z}else{if(RJ($,Q))return;J.uniform3uiv(this.addr,Q),MJ($,Q)}}function uX(J,Q){let $=this.cache;if(Q.x!==void 0){if($[0]!==Q.x||$[1]!==Q.y||$[2]!==Q.z||$[3]!==Q.w)J.uniform4ui(this.addr,Q.x,Q.y,Q.z,Q.w),$[0]=Q.x,$[1]=Q.y,$[2]=Q.z,$[3]=Q.w}else{if(RJ($,Q))return;J.uniform4uiv(this.addr,Q),MJ($,Q)}}function n7(J){if(J.version===0)J.compareFunction=MQ,J.needsUpdate=!0;return J}function cX(J,Q,$){let W=this.cache,Z=$.allocateTextureUnit();if(W[0]!==Z)J.uniform1i(this.addr,Z),W[0]=Z;let K;if(this.type===J.SAMPLER_2D_SHADOW)K=n7(OZ);else K=DZ;$.setTexture2D(Q||K,Z)}function nX(J,Q,$){let W=this.cache,Z=$.allocateTextureUnit();if(W[0]!==Z)J.uniform1i(this.addr,Z),W[0]=Z;$.setTexture3D(Q||kZ,Z)}function sX(J,Q,$){let W=this.cache,Z=$.allocateTextureUnit();if(W[0]!==Z)J.uniform1i(this.addr,Z),W[0]=Z;let K;if(this.type===J.SAMPLER_CUBE_SHADOW)K=n7(RZ);else K=LZ;$.setTextureCube(Q||K,Z)}function iX(J,Q,$){let W=this.cache,Z=$.allocateTextureUnit();if(W[0]!==Z)J.uniform1i(this.addr,Z),W[0]=Z;$.setTexture2DArray(Q||MZ,Z)}function oX(J){switch(J){case 5126:return TX;case 35664:return SX;case 35665:return jX;case 35666:return yX;case 35674:return vX;case 35675:return fX;case 35676:return hX;case 5124:case 35670:return bX;case 35667:case 35671:return xX;case 35668:case 35672:return gX;case 35669:case 35673:return pX;case 5125:return mX;case 36294:return lX;case 36295:return dX;case 36296:return uX;case 35678:case 36198:case 36298:case 36306:case 35682:return cX;case 35679:case 36299:case 36307:return nX;case 35680:case 36300:case 36308:case 36293:return sX;case 36289:case 36303:case 36311:case 36292:return iX}}function aX(J,Q){J.uniform1fv(this.addr,Q)}function rX(J,Q){let $=R8(Q,this.size,2);J.uniform2fv(this.addr,$)}function tX(J,Q){let $=R8(Q,this.size,3);J.uniform3fv(this.addr,$)}function eX(J,Q){let $=R8(Q,this.size,4);J.uniform4fv(this.addr,$)}function JU(J,Q){let $=R8(Q,this.size,4);J.uniformMatrix2fv(this.addr,!1,$)}function QU(J,Q){let $=R8(Q,this.size,9);J.uniformMatrix3fv(this.addr,!1,$)}function $U(J,Q){let $=R8(Q,this.size,16);J.uniformMatrix4fv(this.addr,!1,$)}function WU(J,Q){J.uniform1iv(this.addr,Q)}function ZU(J,Q){J.uniform2iv(this.addr,Q)}function KU(J,Q){J.uniform3iv(this.addr,Q)}function HU(J,Q){J.uniform4iv(this.addr,Q)}function YU(J,Q){J.uniform1uiv(this.addr,Q)}function XU(J,Q){J.uniform2uiv(this.addr,Q)}function UU(J,Q){J.uniform3uiv(this.addr,Q)}function GU(J,Q){J.uniform4uiv(this.addr,Q)}function NU(J,Q,$){let W=this.cache,Z=Q.length,K=c7($,Z);if(!RJ(W,K))J.uniform1iv(this.addr,K),MJ(W,K);let H;if(this.type===J.SAMPLER_2D_SHADOW)H=n7(OZ);else H=DZ;for(let Y=0;Y!==Z;++Y)$.setTexture2D(Q[Y]||H,K[Y])}function EU(J,Q,$){let W=this.cache,Z=Q.length,K=c7($,Z);if(!RJ(W,K))J.uniform1iv(this.addr,K),MJ(W,K);for(let H=0;H!==Z;++H)$.setTexture3D(Q[H]||kZ,K[H])}function qU(J,Q,$){let W=this.cache,Z=Q.length,K=c7($,Z);if(!RJ(W,K))J.uniform1iv(this.addr,K),MJ(W,K);let H;if(this.type===J.SAMPLER_CUBE_SHADOW)H=n7(RZ);else H=LZ;for(let Y=0;Y!==Z;++Y)$.setTextureCube(Q[Y]||H,K[Y])}function FU(J,Q,$){let W=this.cache,Z=Q.length,K=c7($,Z);if(!RJ(W,K))J.uniform1iv(this.addr,K),MJ(W,K);for(let H=0;H!==Z;++H)$.setTexture2DArray(Q[H]||MZ,K[H])}function DU(J){switch(J){case 5126:return aX;case 35664:return rX;case 35665:return tX;case 35666:return eX;case 35674:return JU;case 35675:return QU;case 35676:return $U;case 5124:case 35670:return WU;case 35667:case 35671:return ZU;case 35668:case 35672:return KU;case 35669:case 35673:return HU;case 5125:return YU;case 36294:return XU;case 36295:return UU;case 36296:return GU;case 35678:case 36198:case 36298:case 36306:case 35682:return NU;case 35679:case 36299:case 36307:return EU;case 35680:case 36300:case 36308:case 36293:return qU;case 36289:case 36303:case 36311:case 36292:return FU}}class VZ{constructor(J,Q,$){this.id=J,this.addr=$,this.cache=[],this.type=Q.type,this.setValue=oX(Q.type)}}class BZ{constructor(J,Q,$){this.id=J,this.addr=$,this.cache=[],this.type=Q.type,this.size=Q.size,this.setValue=DU(Q.type)}}class zZ{constructor(J){this.id=J,this.seq=[],this.map={}}setValue(J,Q,$){let W=this.seq;for(let Z=0,K=W.length;Z!==K;++Z){let H=W[Z];H.setValue(J,Q[H.id],$)}}}var iQ=/(\w+)(\])?(\[|\.)?/g;function eW(J,Q){J.seq.push(Q),J.map[Q.id]=Q}function OU(J,Q,$){let W=J.name,Z=W.length;iQ.lastIndex=0;while(!0){let K=iQ.exec(W),H=iQ.lastIndex,Y=K[1],X=K[2]==="]",U=K[3];if(X)Y=Y|0;if(U===void 0||U==="["&&H+2===Z){eW($,U===void 0?new VZ(Y,J,Q):new BZ(Y,J,Q));break}else{let N=$.map[Y];if(N===void 0)N=new zZ(Y),eW($,N);$=N}}}class m8{constructor(J,Q){this.seq=[],this.map={};let $=J.getProgramParameter(Q,J.ACTIVE_UNIFORMS);for(let K=0;K<$;++K){let H=J.getActiveUniform(Q,K),Y=J.getUniformLocation(Q,H.name);OU(H,Y,this)}let W=[],Z=[];for(let K of this.seq)if(K.type===J.SAMPLER_2D_SHADOW||K.type===J.SAMPLER_CUBE_SHADOW||K.type===J.SAMPLER_2D_ARRAY_SHADOW)W.push(K);else Z.push(K);if(W.length>0)this.seq=W.concat(Z)}setValue(J,Q,$,W){let Z=this.map[Q];if(Z!==void 0)Z.setValue(J,$,W)}setOptional(J,Q,$){let W=Q[$];if(W!==void 0)this.setValue(J,$,W)}static upload(J,Q,$,W){for(let Z=0,K=Q.length;Z!==K;++Z){let H=Q[Z],Y=$[H.id];if(Y.needsUpdate!==!1)H.setValue(J,Y.value,W)}}static seqWithValue(J,Q){let $=[];for(let W=0,Z=J.length;W!==Z;++W){let K=J[W];if(K.id in Q)$.push(K)}return $}}function JZ(J,Q,$){let W=J.createShader(Q);return J.shaderSource(W,$),J.compileShader(W),W}var RU=37297,MU=0;function kU(J,Q){let $=J.split(`
`),W=[],Z=Math.max(Q-6,0),K=Math.min(Q+6,$.length);for(let H=Z;H<K;H++){let Y=H+1;W.push(`${Y===Q?">":" "} ${Y}: ${$[H]}`)}return W.join(`
`)}var QZ=new b0;function LU(J){n0._getMatrix(QZ,n0.workingColorSpace,J);let Q=`mat3( ${QZ.elements.map(($)=>$.toFixed(4))} )`;switch(n0.getTransfer(J)){case DQ:return[Q,"LinearTransferOETF"];case HJ:return[Q,"sRGBTransferOETF"];default:return S0("WebGLProgram: Unsupported color space: ",J),[Q,"LinearTransferOETF"]}}function $Z(J,Q,$){let W=J.getShaderParameter(Q,J.COMPILE_STATUS),K=(J.getShaderInfoLog(Q)||"").trim();if(W&&K==="")return"";let H=/ERROR: 0:(\d+)/.exec(K);if(H){let Y=parseInt(H[1]);return $.toUpperCase()+`

`+K+`

`+kU(J.getShaderSource(Q),Y)}else return K}function VU(J,Q){let $=LU(Q);return[`vec4 ${J}( vec4 value ) {`,`	return ${$[1]}( vec4( ${$[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var BU={[I6]:"Linear",[A6]:"Reinhard",[_6]:"Cineon",[P6]:"ACESFilmic",[w6]:"AgX",[T6]:"Neutral",[C6]:"Custom"};function zU(J,Q){let $=BU[Q];if($===void 0)return S0("WebGLProgram: Unsupported toneMapping:",Q),"vec3 "+J+"( vec3 color ) { return LinearToneMapping( color ); }";return"vec3 "+J+"( vec3 color ) { return "+$+"ToneMapping( color ); }"}var l7=new x;function IU(){n0.getLuminanceCoefficients(l7);let J=l7.x.toFixed(4),Q=l7.y.toFixed(4),$=l7.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${J}, ${Q}, ${$} );`,"\treturn dot( weights, rgb );","}"].join(`
`)}function AU(J){return[J.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",J.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(p8).join(`
`)}function _U(J){let Q=[];for(let $ in J){let W=J[$];if(W===!1)continue;Q.push("#define "+$+" "+W)}return Q.join(`
`)}function PU(J,Q){let $={},W=J.getProgramParameter(Q,J.ACTIVE_ATTRIBUTES);for(let Z=0;Z<W;Z++){let K=J.getActiveAttrib(Q,Z),H=K.name,Y=1;if(K.type===J.FLOAT_MAT2)Y=2;if(K.type===J.FLOAT_MAT3)Y=3;if(K.type===J.FLOAT_MAT4)Y=4;$[H]={type:K.type,location:J.getAttribLocation(Q,H),locationSize:Y}}return $}function p8(J){return J!==""}function WZ(J,Q){let $=Q.numSpotLightShadows+Q.numSpotLightMaps-Q.numSpotLightShadowsWithMaps;return J.replace(/NUM_SUN_LIGHTS/g,Q.numSunLights).replace(/NUM_DIR_LIGHTS/g,Q.numDirLights).replace(/NUM_SPOT_LIGHTS/g,Q.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,Q.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,$).replace(/NUM_RECT_AREA_LIGHTS/g,Q.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,Q.numPointLights).replace(/NUM_HEMI_LIGHTS/g,Q.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,Q.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,Q.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,Q.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,Q.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,Q.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,Q.numLightProbeGrids)}function ZZ(J,Q){return J.replace(/NUM_CLIPPING_PLANES/g,Q.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,Q.numClippingPlanes-Q.numClipIntersection)}var CU=/^[ \t]*#include +<([\w\d./]+)>/gm;function aQ(J){return J.replace(CU,wU)}function wU(J,Q){let $=m0[Q];if($===void 0)throw Error("THREE.WebGLProgram: Can not resolve #include <"+Q+">");return aQ($)}var TU=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function KZ(J){return J.replace(TU,SU)}function SU(J,Q,$,W){let Z="";for(let K=parseInt(Q);K<parseInt($);K++)Z+=W.replace(/\[\s*i\s*\]/g,"[ "+K+" ]").replace(/UNROLLED_LOOP_INDEX/g,K);return Z}function HZ(J){let Q=`precision ${J.precision} float;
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
#define LOW_PRECISION`;return Q}var jU={[_8]:"SHADOWMAP_TYPE_PCF",[G8]:"SHADOWMAP_TYPE_VSM"};function yU(J){return jU[J.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var vU={[q8]:"ENVMAP_MODE_REFRACTION"};function fU(J){if(J.envMap===!1)return"ENVMAP_MODE_REFLECTION";return vU[J.envMapMode]||"ENVMAP_MODE_REFLECTION"}var hU={[qW]:"ENVMAP_BLENDING_MULTIPLY",[FW]:"ENVMAP_BLENDING_MIX",[DW]:"ENVMAP_BLENDING_ADD"};function bU(J){if(J.envMap===!1)return"ENVMAP_BLENDING_NONE";return hU[J.combine]||"ENVMAP_BLENDING_NONE"}function xU(J,Q,$,W){let Z=J.getContext(),K=$.defines,H=$.vertexShader,Y=$.fragmentShader,X=yU($),U=$.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",q=fU($),N=bU($),G=AU($),D=_U(K),k=Z.createProgram(),B,E,F=$.glslVersion?"#version "+$.glslVersion+`
`:"";if($.isRawShaderMaterial){if(B=["#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,D].filter(p8).join(`
`),B.length>0)B+=`
`;if(E=["#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,D].filter(p8).join(`
`),E.length>0)E+=`
`}else B=[HZ($),"#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,D,$.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",$.batching?"#define USE_BATCHING":"",$.batchingColor?"#define USE_BATCHING_COLOR":"",$.instancing?"#define USE_INSTANCING":"",$.instancingColor?"#define USE_INSTANCING_COLOR":"",$.instancingMorph?"#define USE_INSTANCING_MORPH":"",$.useFog&&$.fog?"#define USE_FOG":"",$.useFog&&$.fogExp2?"#define FOG_EXP2":"",$.map?"#define USE_MAP":"",$.envMap?"#define USE_ENVMAP":"",$.envMap?"#define "+q:"",$.lightMap?"#define USE_LIGHTMAP":"",$.aoMap?"#define USE_AOMAP":"",$.bumpMap?"#define USE_BUMPMAP":"",$.normalMap?"#define USE_NORMALMAP":"",$.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",$.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",$.displacementMap?"#define USE_DISPLACEMENTMAP":"",$.emissiveMap?"#define USE_EMISSIVEMAP":"",$.anisotropy?"#define USE_ANISOTROPY":"",$.anisotropyMap?"#define USE_ANISOTROPYMAP":"",$.clearcoatMap?"#define USE_CLEARCOATMAP":"",$.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",$.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",$.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",$.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",$.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",$.specularMap?"#define USE_SPECULARMAP":"",$.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",$.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",$.roughnessMap?"#define USE_ROUGHNESSMAP":"",$.metalnessMap?"#define USE_METALNESSMAP":"",$.alphaMap?"#define USE_ALPHAMAP":"",$.alphaHash?"#define USE_ALPHAHASH":"",$.transmission?"#define USE_TRANSMISSION":"",$.transmissionMap?"#define USE_TRANSMISSIONMAP":"",$.thicknessMap?"#define USE_THICKNESSMAP":"",$.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",$.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",$.mapUv?"#define MAP_UV "+$.mapUv:"",$.alphaMapUv?"#define ALPHAMAP_UV "+$.alphaMapUv:"",$.lightMapUv?"#define LIGHTMAP_UV "+$.lightMapUv:"",$.aoMapUv?"#define AOMAP_UV "+$.aoMapUv:"",$.emissiveMapUv?"#define EMISSIVEMAP_UV "+$.emissiveMapUv:"",$.bumpMapUv?"#define BUMPMAP_UV "+$.bumpMapUv:"",$.normalMapUv?"#define NORMALMAP_UV "+$.normalMapUv:"",$.displacementMapUv?"#define DISPLACEMENTMAP_UV "+$.displacementMapUv:"",$.metalnessMapUv?"#define METALNESSMAP_UV "+$.metalnessMapUv:"",$.roughnessMapUv?"#define ROUGHNESSMAP_UV "+$.roughnessMapUv:"",$.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+$.anisotropyMapUv:"",$.clearcoatMapUv?"#define CLEARCOATMAP_UV "+$.clearcoatMapUv:"",$.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+$.clearcoatNormalMapUv:"",$.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+$.clearcoatRoughnessMapUv:"",$.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+$.diffuseRoughnessMapUv:"",$.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+$.iridescenceMapUv:"",$.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+$.iridescenceThicknessMapUv:"",$.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+$.sheenColorMapUv:"",$.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+$.sheenRoughnessMapUv:"",$.specularMapUv?"#define SPECULARMAP_UV "+$.specularMapUv:"",$.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+$.specularColorMapUv:"",$.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+$.specularIntensityMapUv:"",$.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+$.transmissionMapUv:"",$.thicknessMapUv?"#define THICKNESSMAP_UV "+$.thicknessMapUv:"",$.vertexTangents&&$.flatShading===!1?"#define USE_TANGENT":"",$.vertexNormals?"#define HAS_NORMAL":"",$.vertexColors?"#define USE_COLOR":"",$.vertexAlphas?"#define USE_COLOR_ALPHA":"",$.vertexUv1s?"#define USE_UV1":"",$.vertexUv2s?"#define USE_UV2":"",$.vertexUv3s?"#define USE_UV3":"",$.pointsUvs?"#define USE_POINTS_UV":"",$.flatShading?"#define FLAT_SHADED":"",$.skinning?"#define USE_SKINNING":"",$.morphTargets?"#define USE_MORPHTARGETS":"",$.morphNormals&&$.flatShading===!1?"#define USE_MORPHNORMALS":"",$.morphColors?"#define USE_MORPHCOLORS":"",$.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+$.morphTextureStride:"",$.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+$.morphTargetsCount:"",$.doubleSided?"#define DOUBLE_SIDED":"",$.flipSided?"#define FLIP_SIDED":"",$.shadowMapEnabled?"#define USE_SHADOWMAP":"",$.shadowMapEnabled?"#define "+X:"",$.sizeAttenuation?"#define USE_SIZEATTENUATION":"",$.numLightProbes>0?"#define USE_LIGHT_PROBES":"",$.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",$.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","\tattribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","\tattribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","\tuniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","\tattribute vec2 uv1;","#endif","#ifdef USE_UV2","\tattribute vec2 uv2;","#endif","#ifdef USE_UV3","\tattribute vec2 uv3;","#endif","#ifdef USE_TANGENT","\tattribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","\tattribute vec4 color;","#elif defined( USE_COLOR )","\tattribute vec3 color;","#endif","#ifdef USE_SKINNING","\tattribute vec4 skinIndex;","\tattribute vec4 skinWeight;","#endif",`
`].filter(p8).join(`
`),E=[HZ($),"#define SHADER_TYPE "+$.shaderType,"#define SHADER_NAME "+$.shaderName,D,$.useFog&&$.fog?"#define USE_FOG":"",$.useFog&&$.fogExp2?"#define FOG_EXP2":"",$.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",$.map?"#define USE_MAP":"",$.matcap?"#define USE_MATCAP":"",$.envMap?"#define USE_ENVMAP":"",$.envMap?"#define "+U:"",$.envMap?"#define "+q:"",$.envMap?"#define "+N:"",$.envMapPMREM?"#define ENVMAP_MAX_LOD "+$.envMapMaxLod+".0":"",$.envMapPMREM?"#define ENVMAP_SIZE "+$.envMapSize+".0":"",$.lightMap?"#define USE_LIGHTMAP":"",$.aoMap?"#define USE_AOMAP":"",$.bumpMap?"#define USE_BUMPMAP":"",$.normalMap?"#define USE_NORMALMAP":"",$.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",$.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",$.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",$.emissiveMap?"#define USE_EMISSIVEMAP":"",$.anisotropy?"#define USE_ANISOTROPY":"",$.anisotropyMap?"#define USE_ANISOTROPYMAP":"",$.clearcoat?"#define USE_CLEARCOAT":"",$.clearcoatMap?"#define USE_CLEARCOATMAP":"",$.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",$.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",$.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",$.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",$.dispersion?"#define USE_DISPERSION":"",$.retroreflection?"#define USE_RETROREFLECTION":"",$.iridescence?"#define USE_IRIDESCENCE":"",$.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",$.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",$.specularMap?"#define USE_SPECULARMAP":"",$.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",$.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",$.roughnessMap?"#define USE_ROUGHNESSMAP":"",$.metalnessMap?"#define USE_METALNESSMAP":"",$.alphaMap?"#define USE_ALPHAMAP":"",$.alphaTest?"#define USE_ALPHATEST":"",$.alphaHash?"#define USE_ALPHAHASH":"",$.sheen?"#define USE_SHEEN":"",$.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",$.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",$.transmission?"#define USE_TRANSMISSION":"",$.transmissionMap?"#define USE_TRANSMISSIONMAP":"",$.thicknessMap?"#define USE_THICKNESSMAP":"",$.vertexTangents&&$.flatShading===!1?"#define USE_TANGENT":"",$.vertexColors||$.instancingColor?"#define USE_COLOR":"",$.vertexAlphas||$.batchingColor?"#define USE_COLOR_ALPHA":"",$.vertexUv1s?"#define USE_UV1":"",$.vertexUv2s?"#define USE_UV2":"",$.vertexUv3s?"#define USE_UV3":"",$.pointsUvs?"#define USE_POINTS_UV":"",$.gradientMap?"#define USE_GRADIENTMAP":"",$.flatShading?"#define FLAT_SHADED":"",$.doubleSided?"#define DOUBLE_SIDED":"",$.flipSided?"#define FLIP_SIDED":"",$.shadowMapEnabled?"#define USE_SHADOWMAP":"",$.shadowMapEnabled?"#define "+X:"",$.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",$.numLightProbes>0?"#define USE_LIGHT_PROBES":"",$.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",$.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",$.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",$.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",$.toneMapping!==eJ?"#define TONE_MAPPING":"",$.toneMapping!==eJ?m0.tonemapping_pars_fragment:"",$.toneMapping!==eJ?zU("toneMapping",$.toneMapping):"",$.dithering?"#define DITHERING":"",$.opaque?"#define OPAQUE":"",m0.colorspace_pars_fragment,VU("linearToOutputTexel",$.outputColorSpace),IU(),$.useDepthPacking?"#define DEPTH_PACKING "+$.depthPacking:"",`
`].filter(p8).join(`
`);if(H=aQ(H),H=WZ(H,$),H=ZZ(H,$),Y=aQ(Y),Y=WZ(Y,$),Y=ZZ(Y,$),H=KZ(H),Y=KZ(Y),$.isRawShaderMaterial!==!0)F=`#version 300 es
`,B=[G,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+B,E=["#define varying in",$.glslVersion===kQ?"":"layout(location = 0) out highp vec4 pc_fragColor;",$.glslVersion===kQ?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+E;let I=F+B+H,A=F+E+Y,z=JZ(Z,Z.VERTEX_SHADER,I),_=JZ(Z,Z.FRAGMENT_SHADER,A);if(Z.attachShader(k,z),Z.attachShader(k,_),$.index0AttributeName!==void 0)Z.bindAttribLocation(k,0,$.index0AttributeName);else if($.hasPositionAttribute===!0)Z.bindAttribLocation(k,0,"position");Z.linkProgram(k);function T(l){if(J.debug.checkShaderErrors){let j=Z.getProgramInfoLog(k)||"",p=Z.getShaderInfoLog(z)||"",t=Z.getShaderInfoLog(_)||"",P=j.trim(),n=p.trim(),o=t.trim(),h=!0,Z0=!0;if(Z.getProgramParameter(k,Z.LINK_STATUS)===!1)if(h=!1,typeof J.debug.onShaderError==="function")J.debug.onShaderError(Z,k,z,_);else{let d=$Z(Z,z,"vertex"),a=$Z(Z,_,"fragment");v0("WebGLProgram: Shader Error "+Z.getError()+" - VALIDATE_STATUS "+Z.getProgramParameter(k,Z.VALIDATE_STATUS)+`

Material Name: `+l.name+`
Material Type: `+l.type+`

Program Info Log: `+P+`
`+d+`
`+a)}else if(P!=="")S0("WebGLProgram: Program Info Log:",P);else if(n===""||o==="")Z0=!1;if(Z0)l.diagnostics={runnable:h,programLog:P,vertexShader:{log:n,prefix:B},fragmentShader:{log:o,prefix:E}}}Z.deleteShader(z),Z.deleteShader(_),O=new m8(Z,k),L=PU(Z,k)}let O;this.getUniforms=function(){if(O===void 0)T(this);return O};let L;this.getAttributes=function(){if(L===void 0)T(this);return L};let y=$.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){if(y===!1)y=Z.getProgramParameter(k,RU);return y},this.destroy=function(){W.releaseStatesOfProgram(this),Z.deleteProgram(k),this.program=void 0},this.type=$.shaderType,this.name=$.shaderName,this.id=MU++,this.cacheKey=Q,this.usedTimes=1,this.program=k,this.vertexShader=z,this.fragmentShader=_,this}var gU=0;class IZ{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(J,Q,$){let W=this._getShaderCacheForMaterial(J);if(W.has(Q)===!1)W.add(Q),Q.usedTimes++;if(W.has($)===!1)W.add($),$.usedTimes++;return this}remove(J){let Q=this.materialCache.get(J);for(let $ of Q)if($.usedTimes--,$.usedTimes===0)this.shaderCache.delete($.code);return this.materialCache.delete(J),this}getVertexShaderStage(J){return this._getShaderStage(J.vertexShader)}getFragmentShaderStage(J){return this._getShaderStage(J.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(J){let Q=this.materialCache,$=Q.get(J);if($===void 0)$=new Set,Q.set(J,$);return $}_getShaderStage(J){let Q=this.shaderCache,$=Q.get(J);if($===void 0)$=new AZ(J),Q.set(J,$);return $}}class AZ{constructor(J){this.id=gU++,this.code=J,this.usedTimes=0}}function pU(J){return J===g9||J===_7||J===P7}function mU(J,Q,$,W,Z,K){let H=new w7,Y=new IZ,X=new Set,U=[],q=new Map,N=W.logarithmicDepthBuffer,G={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function D(O){if(X.add(O),O===0)return"uv";return`uv${O}`}function k(O,L,y,l,j,p){let t=l.fog,P=j.geometry,n=O.isMeshStandardMaterial||O.isMeshLambertMaterial||O.isMeshPhongMaterial?l.environment:null,o=O.isMeshStandardMaterial||O.isMeshLambertMaterial&&!O.envMap||O.isMeshPhongMaterial&&!O.envMap,h=Q.get(O.envMap||n,o),Z0=G[O.type],d=W.precision;if(O.precision!==null){if(d=W.getMaxPrecision(O.precision),d!==O.precision)S0("WebGLProgram.getParameters:",O.precision,"not supported, using",d,"instead.")}let a=P.morphAttributes.position||P.morphAttributes.normal||P.morphAttributes.color,Q0=a!==void 0?a.length:0,M0=0;if(P.morphAttributes.position!==void 0)M0=1;if(P.morphAttributes.normal!==void 0)M0=2;if(P.morphAttributes.color!==void 0)M0=3;let i,$0,k0,A0;if(Z0){let D0=$9[Z0];i=D0.vertexShader,$0=D0.fragmentShader}else{i=O.vertexShader,$0=O.fragmentShader;let D0=Y.getVertexShaderStage(O),WJ=Y.getFragmentShaderStage(O);Y.update(O,D0,WJ),k0=D0.id,A0=WJ.id}let P0=J.getRenderTarget(),R0=J.state.buffers.depth.getReversed(),a0=j.isInstancedMesh===!0,g0=j.isBatchedMesh===!0,f0=!!O.map,$J=!!O.matcap,l0=!!h,XJ=l0&&h.isPMREMTexture===!0,GJ=!!O.aoMap,ZJ=!!O.lightMap,zJ=!!O.bumpMap&&O.wireframe===!1,J0=!!O.normalMap,C0=!!O.displacementMap,j0=!!O.emissiveMap,h0=!!O.metalnessMap,i0=!!O.roughnessMap,S=O.anisotropy>0,SJ=O.clearcoat>0,r0=O.diffuseRoughness>0,qJ=O.dispersion>0,E0=O.retroreflectivity>0,t0=O.iridescence>0,T0=O.sheen>0,y0=O.transmission>0,OJ=S&&!!O.anisotropyMap,V=SJ&&!!O.clearcoatMap,R=SJ&&!!O.clearcoatNormalMap,v=SJ&&!!O.clearcoatRoughnessMap,e=r0&&!!O.diffuseRoughnessMap,r=t0&&!!O.iridescenceMap,K0=t0&&!!O.iridescenceThicknessMap,X0=T0&&!!O.sheenColorMap,m=T0&&!!O.sheenRoughnessMap,c=!!O.specularMap,H0=!!O.specularColorMap,C=!!O.specularIntensityMap,s=y0&&!!O.transmissionMap,u=y0&&!!O.thicknessMap,W0=!!O.gradientMap,Y0=!!O.alphaMap,N0=O.alphaTest>0,_0=!!O.alphaHash,I0=!!O.extensions,F0=eJ;if(O.toneMapped){if(P0===null||P0.isXRRenderTarget===!0)F0=J.toneMapping}let w0=XJ?h.isCompressedCubeTexture?h.image[0].mipmaps:h.mipmaps:null,p0={shaderID:Z0,shaderType:O.type,shaderName:O.name,vertexShader:i,fragmentShader:$0,defines:O.defines,customVertexShaderID:k0,customFragmentShaderID:A0,isRawShaderMaterial:O.isRawShaderMaterial===!0,glslVersion:O.glslVersion,precision:d,batching:g0,batchingColor:g0&&j._colorsTexture!==null,instancing:a0,instancingColor:a0&&j.instanceColor!==null,instancingMorph:a0&&j.morphTexture!==null,outputColorSpace:P0===null?J.outputColorSpace:P0.isXRRenderTarget===!0?P0.texture.colorSpace:n0.workingColorSpace,alphaToCoverage:!!O.alphaToCoverage,map:f0,matcap:$J,envMap:l0,envMapMode:l0&&h.mapping,envMapPMREM:XJ,envMapMaxLod:XJ?w0.length-1:null,envMapSize:XJ?w0[0].width:null,aoMap:GJ,lightMap:ZJ,bumpMap:zJ,normalMap:J0,displacementMap:C0,emissiveMap:j0,normalMapObjectSpace:J0&&O.normalMapType===_W,normalMapTangentSpace:J0&&O.normalMapType===qQ,packedNormalMap:J0&&O.normalMapType===qQ&&pU(O.normalMap.format),metalnessMap:h0,roughnessMap:i0,anisotropy:S,anisotropyMap:OJ,clearcoat:SJ,clearcoatMap:V,clearcoatNormalMap:R,clearcoatRoughnessMap:v,diffuseRoughness:r0,diffuseRoughnessMap:e,dispersion:qJ,retroreflection:E0,iridescence:t0,iridescenceMap:r,iridescenceThicknessMap:K0,sheen:T0,sheenColorMap:X0,sheenRoughnessMap:m,specularMap:c,specularColorMap:H0,specularIntensityMap:C,transmission:y0,transmissionMap:s,thicknessMap:u,gradientMap:W0,opaque:O.transparent===!1&&O.blending===P8&&O.alphaToCoverage===!1,alphaMap:Y0,alphaTest:N0,alphaHash:_0,combine:O.combine,mapUv:f0&&D(O.map.channel),aoMapUv:GJ&&D(O.aoMap.channel),lightMapUv:ZJ&&D(O.lightMap.channel),bumpMapUv:zJ&&D(O.bumpMap.channel),normalMapUv:J0&&D(O.normalMap.channel),displacementMapUv:C0&&D(O.displacementMap.channel),emissiveMapUv:j0&&D(O.emissiveMap.channel),metalnessMapUv:h0&&D(O.metalnessMap.channel),roughnessMapUv:i0&&D(O.roughnessMap.channel),anisotropyMapUv:OJ&&D(O.anisotropyMap.channel),clearcoatMapUv:V&&D(O.clearcoatMap.channel),clearcoatNormalMapUv:R&&D(O.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:v&&D(O.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:e&&D(O.diffuseRoughnessMap.channel),iridescenceMapUv:r&&D(O.iridescenceMap.channel),iridescenceThicknessMapUv:K0&&D(O.iridescenceThicknessMap.channel),sheenColorMapUv:X0&&D(O.sheenColorMap.channel),sheenRoughnessMapUv:m&&D(O.sheenRoughnessMap.channel),specularMapUv:c&&D(O.specularMap.channel),specularColorMapUv:H0&&D(O.specularColorMap.channel),specularIntensityMapUv:C&&D(O.specularIntensityMap.channel),transmissionMapUv:s&&D(O.transmissionMap.channel),thicknessMapUv:u&&D(O.thicknessMap.channel),alphaMapUv:Y0&&D(O.alphaMap.channel),vertexTangents:!!P.attributes.tangent&&(J0||S),vertexNormals:!!P.attributes.normal,vertexColors:O.vertexColors,vertexAlphas:O.vertexColors===!0&&!!P.attributes.color&&P.attributes.color.itemSize===4,pointsUvs:j.isPoints===!0&&!!P.attributes.uv&&(f0||Y0),fog:!!t,useFog:O.fog===!0,fogExp2:!!t&&t.isFogExp2,flatShading:O.wireframe===!1&&(O.flatShading===!0||P.attributes.normal===void 0&&J0===!1&&(O.isMeshLambertMaterial||O.isMeshPhongMaterial||O.isMeshStandardMaterial||O.isMeshPhysicalMaterial)),sizeAttenuation:O.sizeAttenuation===!0,logarithmicDepthBuffer:N,reversedDepthBuffer:R0,skinning:j.isSkinnedMesh===!0,hasPositionAttribute:P.attributes.position!==void 0,morphTargets:P.morphAttributes.position!==void 0,morphNormals:P.morphAttributes.normal!==void 0,morphColors:P.morphAttributes.color!==void 0,morphTargetsCount:Q0,morphTextureStride:M0,numSunLights:L.sun.length,numDirLights:L.directional.length,numPointLights:L.point.length,numSpotLights:L.spot.length,numSpotLightMaps:L.spotLightMap.length,numRectAreaLights:L.rectArea.length,numHemiLights:L.hemi.length,numSunLightShadows:L.sunShadowMap.length,numDirLightShadows:L.directionalShadowMap.length,numPointLightShadows:L.pointShadowMap.length,numSpotLightShadows:L.spotShadowMap.length,numSpotLightShadowsWithMaps:L.numSpotLightShadowsWithMaps,numLightProbes:L.numLightProbes,numLightProbeGrids:p.filter((D0)=>D0.texture!==null).length,numClippingPlanes:K.numPlanes,numClipIntersection:K.numIntersection,dithering:O.dithering,shadowMapEnabled:J.shadowMap.enabled&&y.length>0,shadowMapType:J.shadowMap.type,toneMapping:F0,decodeVideoTexture:f0&&O.map.isVideoTexture===!0&&n0.getTransfer(O.map.colorSpace)===HJ,decodeVideoTextureEmissive:j0&&O.emissiveMap.isVideoTexture===!0&&n0.getTransfer(O.emissiveMap.colorSpace)===HJ,premultipliedAlpha:O.premultipliedAlpha,doubleSided:O.side===tJ,flipSided:O.side===vJ,useDepthPacking:O.depthPacking>=0,depthPacking:O.depthPacking||0,index0AttributeName:O.index0AttributeName,extensionClipCullDistance:I0&&O.extensions.clipCullDistance===!0&&$.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(I0&&O.extensions.multiDraw===!0||g0)&&$.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:$.has("KHR_parallel_shader_compile"),customProgramCacheKey:O.customProgramCacheKey()};return p0.vertexUv1s=X.has(1),p0.vertexUv2s=X.has(2),p0.vertexUv3s=X.has(3),X.clear(),p0}function B(O){let L=[];if(O.shaderID)L.push(O.shaderID);else L.push(O.customVertexShaderID),L.push(O.customFragmentShaderID);if(O.defines!==void 0)for(let y in O.defines)L.push(y),L.push(O.defines[y]);if(O.isRawShaderMaterial===!1)E(L,O),F(L,O),L.push(J.outputColorSpace);return L.push(O.customProgramCacheKey),L.join()}function E(O,L){O.push(L.precision),O.push(L.outputColorSpace),O.push(L.envMapMode),O.push(L.envMapPMREM),O.push(L.envMapMaxLod),O.push(L.envMapSize),O.push(L.mapUv),O.push(L.alphaMapUv),O.push(L.lightMapUv),O.push(L.aoMapUv),O.push(L.bumpMapUv),O.push(L.normalMapUv),O.push(L.displacementMapUv),O.push(L.emissiveMapUv),O.push(L.metalnessMapUv),O.push(L.roughnessMapUv),O.push(L.anisotropyMapUv),O.push(L.clearcoatMapUv),O.push(L.clearcoatNormalMapUv),O.push(L.clearcoatRoughnessMapUv),O.push(L.diffuseRoughnessMapUv),O.push(L.iridescenceMapUv),O.push(L.iridescenceThicknessMapUv),O.push(L.sheenColorMapUv),O.push(L.sheenRoughnessMapUv),O.push(L.specularMapUv),O.push(L.specularColorMapUv),O.push(L.specularIntensityMapUv),O.push(L.transmissionMapUv),O.push(L.thicknessMapUv),O.push(L.combine),O.push(L.fogExp2),O.push(L.sizeAttenuation),O.push(L.morphTargetsCount),O.push(L.numSunLights),O.push(L.numDirLights),O.push(L.numPointLights),O.push(L.numSpotLights),O.push(L.numSpotLightMaps),O.push(L.numHemiLights),O.push(L.numRectAreaLights),O.push(L.numSunLightShadows),O.push(L.numDirLightShadows),O.push(L.numPointLightShadows),O.push(L.numSpotLightShadows),O.push(L.numSpotLightShadowsWithMaps),O.push(L.numLightProbes),O.push(L.numLightProbeGrids),O.push(L.shadowMapType),O.push(L.toneMapping),O.push(L.numClippingPlanes),O.push(L.numClipIntersection),O.push(L.depthPacking)}function F(O,L){if(H.disableAll(),L.instancing)H.enable(0);if(L.instancingColor)H.enable(1);if(L.instancingMorph)H.enable(2);if(L.matcap)H.enable(3);if(L.envMap)H.enable(4);if(L.normalMapObjectSpace)H.enable(5);if(L.normalMapTangentSpace)H.enable(6);if(L.clearcoat)H.enable(7);if(L.iridescence)H.enable(8);if(L.alphaTest)H.enable(9);if(L.vertexColors)H.enable(10);if(L.vertexAlphas)H.enable(11);if(L.vertexUv1s)H.enable(12);if(L.vertexUv2s)H.enable(13);if(L.vertexUv3s)H.enable(14);if(L.vertexTangents)H.enable(15);if(L.anisotropy)H.enable(16);if(L.alphaHash)H.enable(17);if(L.batching)H.enable(18);if(L.dispersion)H.enable(19);if(L.retroreflection)H.enable(24);if(L.diffuseRoughness)H.enable(25);if(L.batchingColor)H.enable(20);if(L.gradientMap)H.enable(21);if(L.packedNormalMap)H.enable(22);if(L.vertexNormals)H.enable(23);if(O.push(H.mask),H.disableAll(),L.fog)H.enable(0);if(L.useFog)H.enable(1);if(L.flatShading)H.enable(2);if(L.logarithmicDepthBuffer)H.enable(3);if(L.reversedDepthBuffer)H.enable(4);if(L.skinning)H.enable(5);if(L.morphTargets)H.enable(6);if(L.morphNormals)H.enable(7);if(L.morphColors)H.enable(8);if(L.premultipliedAlpha)H.enable(9);if(L.shadowMapEnabled)H.enable(10);if(L.doubleSided)H.enable(11);if(L.flipSided)H.enable(12);if(L.useDepthPacking)H.enable(13);if(L.dithering)H.enable(14);if(L.transmission)H.enable(15);if(L.sheen)H.enable(16);if(L.opaque)H.enable(17);if(L.pointsUvs)H.enable(18);if(L.decodeVideoTexture)H.enable(19);if(L.decodeVideoTextureEmissive)H.enable(20);if(L.alphaToCoverage)H.enable(21);if(L.numLightProbeGrids>0)H.enable(22);if(L.hasPositionAttribute)H.enable(23);O.push(H.mask)}function I(O){let L=G[O.type],y;if(L){let l=$9[L];y=gW.clone(l.uniforms)}else y=O.uniforms;return y}function A(O,L){let y=q.get(L);if(y!==void 0)++y.usedTimes;else y=new xU(J,L,O,Z),U.push(y),q.set(L,y);return y}function z(O){if(--O.usedTimes===0){let L=U.indexOf(O);U[L]=U[U.length-1],U.pop(),q.delete(O.cacheKey),O.destroy()}}function _(O){Y.remove(O)}function T(){Y.dispose()}return{getParameters:k,getProgramCacheKey:B,getUniforms:I,acquireProgram:A,releaseProgram:z,releaseShaderCache:_,programs:U,dispose:T}}function lU(){let J=new WeakMap;function Q(H){return J.has(H)}function $(H){let Y=J.get(H);if(Y===void 0)Y={},J.set(H,Y);return Y}function W(H){J.delete(H)}function Z(H,Y,X){J.get(H)[Y]=X}function K(){J=new WeakMap}return{has:Q,get:$,remove:W,update:Z,dispose:K}}function dU(J,Q){if(J.groupOrder!==Q.groupOrder)return J.groupOrder-Q.groupOrder;else if(J.renderOrder!==Q.renderOrder)return J.renderOrder-Q.renderOrder;else if(J.material.id!==Q.material.id)return J.material.id-Q.material.id;else if(J.materialVariant!==Q.materialVariant)return J.materialVariant-Q.materialVariant;else if(J.z!==Q.z)return J.z-Q.z;else return J.id-Q.id}function YZ(J,Q){if(J.groupOrder!==Q.groupOrder)return J.groupOrder-Q.groupOrder;else if(J.renderOrder!==Q.renderOrder)return J.renderOrder-Q.renderOrder;else if(J.z!==Q.z)return Q.z-J.z;else return J.id-Q.id}function XZ(){let J=[],Q=0,$=[],W=[],Z=[];function K(){Q=0,$.length=0,W.length=0,Z.length=0}function H(G){let D=0;if(G.isInstancedMesh)D+=2;if(G.isSkinnedMesh)D+=1;return D}function Y(G,D,k,B,E,F){let I=J[Q];if(I===void 0)I={id:G.id,object:G,geometry:D,material:k,materialVariant:H(G),groupOrder:B,renderOrder:G.renderOrder,z:E,group:F},J[Q]=I;else I.id=G.id,I.object=G,I.geometry=D,I.material=k,I.materialVariant=H(G),I.groupOrder=B,I.renderOrder=G.renderOrder,I.z=E,I.group=F;return Q++,I}function X(G,D,k,B,E,F,I){if(I.reversedDepth===!0)E=-E;let A=Y(G,D,k,B,E,F);if(k.transmission>0)W.push(A);else if(k.transparent===!0)Z.push(A);else $.push(A)}function U(G,D,k,B,E,F){let I=Y(G,D,k,B,E,F);if(k.transmission>0)W.unshift(I);else if(k.transparent===!0)Z.unshift(I);else $.unshift(I)}function q(G,D){if($.length>1)$.sort(G||dU);if(W.length>1)W.sort(D||YZ);if(Z.length>1)Z.sort(D||YZ)}function N(){for(let G=Q,D=J.length;G<D;G++){let k=J[G];if(k.id===null)break;k.id=null,k.object=null,k.geometry=null,k.material=null,k.group=null}}return{opaque:$,transmissive:W,transparent:Z,init:K,push:X,unshift:U,finish:N,sort:q}}function uU(){let J=new WeakMap;function Q(W,Z){let K=J.get(W),H;if(K===void 0)H=new XZ,J.set(W,[H]);else if(Z>=K.length)H=new XZ,K.push(H);else H=K[Z];return H}function $(){J=new WeakMap}return{get:Q,dispose:$}}function cU(){let J={};return{get:function(Q){if(J[Q.id]!==void 0)return J[Q.id];let $;switch(Q.type){case"SunLight":case"DirectionalLight":$={direction:new x,color:new d0};break;case"SpotLight":$={position:new x,direction:new x,color:new d0,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":$={position:new x,color:new d0,distance:0,decay:0};break;case"HemisphereLight":$={direction:new x,skyColor:new d0,groundColor:new d0};break;case"RectAreaLight":$={color:new d0,position:new x,halfWidth:new x,halfHeight:new x};break}return J[Q.id]=$,$}}}function nU(){let J={};return{get:function(Q){if(J[Q.id]!==void 0)return J[Q.id];let $;switch(Q.type){case"SunLight":case"DirectionalLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new JJ};break;case"SpotLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new JJ};break;case"PointLight":$={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new JJ,shadowCameraNear:1,shadowCameraFar:1000};break}return J[Q.id]=$,$}}}var sU=0;function iU(J,Q){return(Q.castShadow?2:0)-(J.castShadow?2:0)+(Q.map?1:0)-(J.map?1:0)}function oU(J){let Q=new cU,$=nU(),W={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let U=0;U<9;U++)W.probe.push(new x);let Z=new x,K=new UJ,H=new UJ;function Y(U){let q=0,N=0,G=0;for(let p=0;p<9;p++)W.probe[p].set(0,0,0);let D=0,k=0,B=0,E=0,F=0,I=0,A=0,z=0,_=0,T=0,O=0,L=0,y=0,l=0;U.sort(iU);for(let p=0,t=U.length;p<t;p++){let P=U[p],n=P.color,o=P.intensity,h=P.distance,Z0=null;if(P.shadow&&P.shadow.map)if(P.shadow.map.texture.format===g9)Z0=P.shadow.map.texture;else Z0=P.shadow.map.depthTexture||P.shadow.map.texture;if(P.isAmbientLight)q+=n.r*o,N+=n.g*o,G+=n.b*o;else if(P.isLightProbe){for(let d=0;d<9;d++)W.probe[d].addScaledVector(P.sh.coefficients[d],o);l++}else if(P.isSunLight){let d=Q.get(P);if(d.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let a=P.shadow,Q0=$.get(P);Q0.shadowIntensity=a.intensity,Q0.shadowBias=a.bias,Q0.shadowNormalBias=a.normalBias,Q0.shadowRadius=a.radius,Q0.shadowMapSize.copy(a.mapSize).multiply(a.getFrameExtents()),W.sunShadow[k]=Q0,W.sunShadowMap[k]=Z0;let M0=a.getViewportCount();for(let i=0;i<M0;i++)W.sunShadowMatrix[B+i]=a.getMatrix(i),W.sunShadowCascade[B+i]=a._cascadeData[i];B+=M0,k++}W.sun[D]=d,D++}else if(P.isDirectionalLight){let d=Q.get(P);if(d.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let a=P.shadow,Q0=$.get(P);Q0.shadowIntensity=a.intensity,Q0.shadowBias=a.bias,Q0.shadowNormalBias=a.normalBias,Q0.shadowRadius=a.radius,Q0.shadowMapSize=a.mapSize,W.directionalShadow[E]=Q0,W.directionalShadowMap[E]=Z0,W.directionalShadowMatrix[E]=P.shadow.matrix,_++}W.directional[E]=d,E++}else if(P.isSpotLight){let d=Q.get(P);d.position.setFromMatrixPosition(P.matrixWorld),d.color.copy(n).multiplyScalar(o),d.distance=h,d.coneCos=Math.cos(P.angle),d.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),d.decay=P.decay,W.spot[I]=d;let a=P.shadow;if(P.map){if(W.spotLightMap[L]=P.map,L++,a.updateMatrices(P),P.castShadow)y++}if(W.spotLightMatrix[I]=a.matrix,P.castShadow){let Q0=$.get(P);Q0.shadowIntensity=a.intensity,Q0.shadowBias=a.bias,Q0.shadowNormalBias=a.normalBias,Q0.shadowRadius=a.radius,Q0.shadowMapSize=a.mapSize,W.spotShadow[I]=Q0,W.spotShadowMap[I]=Z0,O++}I++}else if(P.isRectAreaLight){let d=Q.get(P);d.color.copy(n).multiplyScalar(o),d.halfWidth.set(P.width*0.5,0,0),d.halfHeight.set(0,P.height*0.5,0),W.rectArea[A]=d,A++}else if(P.isPointLight){let d=Q.get(P);if(d.color.copy(P.color).multiplyScalar(P.intensity),d.distance=P.distance,d.decay=P.decay,P.castShadow){let a=P.shadow,Q0=$.get(P);Q0.shadowIntensity=a.intensity,Q0.shadowBias=a.bias,Q0.shadowNormalBias=a.normalBias,Q0.shadowRadius=a.radius,Q0.shadowMapSize=a.mapSize,Q0.shadowCameraNear=a.camera.near,Q0.shadowCameraFar=a.camera.far,W.pointShadow[F]=Q0,W.pointShadowMap[F]=Z0,W.pointShadowMatrix[F]=P.shadow.matrix,T++}W.point[F]=d,F++}else if(P.isHemisphereLight){let d=Q.get(P);d.skyColor.copy(P.color).multiplyScalar(o),d.groundColor.copy(P.groundColor).multiplyScalar(o),W.hemi[z]=d,z++}}if(A>0)if(J.has("OES_texture_float_linear")===!0)W.rectAreaLTC1=q0.LTC_FLOAT_1,W.rectAreaLTC2=q0.LTC_FLOAT_2;else W.rectAreaLTC1=q0.LTC_HALF_1,W.rectAreaLTC2=q0.LTC_HALF_2;W.ambient[0]=q,W.ambient[1]=N,W.ambient[2]=G;let j=W.hash;if(j.sunLength!==D||j.directionalLength!==E||j.pointLength!==F||j.spotLength!==I||j.rectAreaLength!==A||j.hemiLength!==z||j.numSunShadows!==k||j.numDirectionalShadows!==_||j.numPointShadows!==T||j.numSpotShadows!==O||j.numSpotMaps!==L||j.numLightProbes!==l)W.sun.length=D,W.directional.length=E,W.spot.length=I,W.rectArea.length=A,W.point.length=F,W.hemi.length=z,W.sunShadow.length=k,W.sunShadowMap.length=k,W.sunShadowMatrix.length=B,W.sunShadowCascade.length=B,W.directionalShadow.length=_,W.directionalShadowMap.length=_,W.directionalShadowMatrix.length=_,W.pointShadow.length=T,W.pointShadowMap.length=T,W.pointShadowMatrix.length=T,W.spotShadow.length=O,W.spotShadowMap.length=O,W.spotLightMatrix.length=O+L-y,W.spotLightMap.length=L,W.numSpotLightShadowsWithMaps=y,W.numLightProbes=l,j.sunLength=D,j.directionalLength=E,j.pointLength=F,j.spotLength=I,j.rectAreaLength=A,j.hemiLength=z,j.numSunShadows=k,j.numDirectionalShadows=_,j.numPointShadows=T,j.numSpotShadows=O,j.numSpotMaps=L,j.numLightProbes=l,W.version=sU++}function X(U,q){let N=0,G=0,D=0,k=0,B=0,E=0,F=q.matrixWorldInverse;for(let I=0,A=U.length;I<A;I++){let z=U[I];if(z.isSunLight){let _=W.sun[N];_.direction.setFromMatrixPosition(z.matrixWorld),_.direction.transformDirection(F),N++}else if(z.isDirectionalLight){let _=W.directional[G];_.direction.setFromMatrixPosition(z.matrixWorld),Z.setFromMatrixPosition(z.target.matrixWorld),_.direction.sub(Z),_.direction.transformDirection(F),G++}else if(z.isSpotLight){let _=W.spot[k];_.position.setFromMatrixPosition(z.matrixWorld),_.position.applyMatrix4(F),_.direction.setFromMatrixPosition(z.matrixWorld),Z.setFromMatrixPosition(z.target.matrixWorld),_.direction.sub(Z),_.direction.transformDirection(F),k++}else if(z.isRectAreaLight){let _=W.rectArea[B];_.position.setFromMatrixPosition(z.matrixWorld),_.position.applyMatrix4(F),H.identity(),K.copy(z.matrixWorld),K.premultiply(F),H.extractRotation(K),_.halfWidth.set(z.width*0.5,0,0),_.halfHeight.set(0,z.height*0.5,0),_.halfWidth.applyMatrix4(H),_.halfHeight.applyMatrix4(H),B++}else if(z.isPointLight){let _=W.point[D];_.position.setFromMatrixPosition(z.matrixWorld),_.position.applyMatrix4(F),D++}else if(z.isHemisphereLight){let _=W.hemi[E];_.direction.setFromMatrixPosition(z.matrixWorld),_.direction.transformDirection(F),E++}}}return{setup:Y,setupView:X,state:W}}function UZ(J){let Q=new oU(J),$=[],W=[],Z=[];function K(N){q.camera=N,$.length=0,W.length=0,Z.length=0}function H(N){if(N.isLightProbeGrid)Z.push(N);else $.push(N)}function Y(N){W.push(N)}function X(){Q.setup($),Z.sort((N,G)=>N.priority-G.priority||N.id-G.id)}function U(N){Q.setupView($,N)}let q={lightsArray:$,shadowsArray:W,lightProbeGridArray:Z,camera:null,lights:Q,transmissionRenderTarget:{},textureUnits:0};return{init:K,state:q,setupLights:X,setupLightsView:U,pushLight:H,pushShadow:Y}}function aU(J){let Q=new WeakMap;function $(Z,K=0){let H=Q.get(Z),Y;if(H===void 0)Y=new UZ(J),Q.set(Z,[Y]);else if(K>=H.length)Y=new UZ(J),H.push(Y);else Y=H[K];return Y}function W(){Q=new WeakMap}return{get:$,dispose:W}}var rU=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,tU=`uniform sampler2D shadow_pass;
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
}`,eU=[new x(1,0,0),new x(-1,0,0),new x(0,1,0),new x(0,-1,0),new x(0,0,1),new x(0,0,-1)],JG=[new x(0,-1,0),new x(0,-1,0),new x(0,0,1),new x(0,0,-1),new x(0,-1,0),new x(0,-1,0)],GZ=new UJ,g8=new x,oQ=new x;function QG(J,Q,$){let W=new U8,Z=new JJ,K=new JJ,H=new EJ,Y=new SQ,X=new jQ,U={},q=$.maxTextureSize,N={[N8]:vJ,[vJ]:N8,[tJ]:tJ},G=new O9({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new JJ},radius:{value:4}},vertexShader:rU,fragmentShader:tU}),D=G.clone();D.defines.HORIZONTAL_PASS=1;let k=new gJ;k.setAttribute("position",new bJ(new Float32Array([-1,-1,0.5,3,-1,0.5,-1,3,0.5]),3));let B=new D9(k,G),E=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=_8;let F=this.type;this.render=function(T,O,L){if(E.enabled===!1)return;if(E.autoUpdate===!1&&E.needsUpdate===!1)return;if(T.length===0)return;if(this.type===g$)S0("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=_8;let y=J.getRenderTarget(),l=J.getActiveCubeFace(),j=J.getActiveMipmapLevel(),p=J.state;if(p.setBlending(b9),p.buffers.depth.getReversed()===!0)p.buffers.color.setClear(0,0,0,0);else p.buffers.color.setClear(1,1,1,1);p.buffers.depth.setTest(!0),p.setScissorTest(!1);let t=F!==this.type;if(t)O.traverse(function(P){if(P.material)if(Array.isArray(P.material))P.material.forEach((n)=>n.needsUpdate=!0);else P.material.needsUpdate=!0});for(let P=0,n=T.length;P<n;P++){let o=T[P],h=o.shadow;if(h===void 0){S0("WebGLShadowMap:",o,"has no shadow.");continue}if(h.autoUpdate===!1&&h.needsUpdate===!1)continue;Z.copy(h.mapSize);let Z0=h.getFrameExtents();if(Z.multiply(Z0),K.copy(h.mapSize),Z.x>q||Z.y>q){if(Z.x>q)K.x=Math.floor(q/Z0.x),Z.x=K.x*Z0.x,h.mapSize.x=K.x;if(Z.y>q)K.y=Math.floor(q/Z0.y),Z.y=K.y*Z0.y,h.mapSize.y=K.y}let d=J.state.buffers.depth.getReversed();if(h.camera._reversedDepth=d,h.map===null||t===!0){if(h.map!==null){if(h.map.depthTexture!==null)h.map.depthTexture.dispose(),h.map.depthTexture=null;h.map.dispose()}if(this.type===G8){if(o.isPointLight){S0("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}h.map=new dJ(Z.x,Z.y,{format:g9,type:J9,minFilter:lJ,magFilter:lJ,generateMipmaps:!1}),h.map.texture.name=o.name+".shadowMap",h.map.depthTexture=new w9(Z.x,Z.y,N9),h.map.depthTexture.name=o.name+".shadowMapDepth",h.map.depthTexture.format=F8,h.map.depthTexture.compareFunction=null,h.map.depthTexture.minFilter=I9,h.map.depthTexture.magFilter=I9}else{if(o.isPointLight)h.map=new u7(Z.x),h.map.depthTexture=new h7(Z.x,_9);else h.map=new dJ(Z.x,Z.y),h.map.depthTexture=new w9(Z.x,Z.y,_9);if(h.map.depthTexture.name=o.name+".shadowMap",h.map.depthTexture.format=F8,this.type===_8)h.map.depthTexture.compareFunction=d?RQ:OQ,h.map.depthTexture.minFilter=lJ,h.map.depthTexture.magFilter=lJ;else h.map.depthTexture.compareFunction=null,h.map.depthTexture.minFilter=I9,h.map.depthTexture.magFilter=I9}h.camera.updateProjectionMatrix()}if(h.map.isWebGLCubeRenderTarget!==!0&&(h.map.width!==Z.x||h.map.height!==Z.y))h.map.setSize(Z.x,Z.y);let a=h.map.isWebGLCubeRenderTarget?6:h.getViewportCount();if(o.isPointLight!==!0)h.updateMatrices(o,L);let Q0=(h.camera.layers.mask&4294967294)!==0?h.camera.layers:L.layers;for(let M0=0;M0<a;M0++){let i=h.getCamera(M0);if(o.isPointLight){let{camera:$0,matrix:k0}=h,A0=o.distance||$0.far;if(A0!==$0.far)$0.far=A0,$0.updateProjectionMatrix();g8.setFromMatrixPosition(o.matrixWorld),$0.position.copy(g8),oQ.copy($0.position),oQ.add(eU[M0]),$0.up.copy(JG[M0]),$0.lookAt(oQ),$0.updateMatrixWorld(),k0.makeTranslation(-g8.x,-g8.y,-g8.z),GZ.multiplyMatrices($0.projectionMatrix,$0.matrixWorldInverse),h._frustum.setFromProjectionMatrix(GZ,$0.coordinateSystem,$0.reversedDepth)}if(h.map.isWebGLCubeRenderTarget)J.setRenderTarget(h.map,M0),J.clear();else{if(M0===0)J.setRenderTarget(h.map),J.clear();let $0=h.getViewport(M0);H.set(K.x*$0.x,K.y*$0.y,K.x*$0.z,K.y*$0.w),p.viewport(H)}W=h.getFrustum(M0),z(O,L,i,o,Q0,this.type)}if(h.isPointLightShadow!==!0&&this.type===G8)I(h,L);h.needsUpdate=!1}F=this.type,E.needsUpdate=!1,J.setRenderTarget(y,l,j)};function I(T,O){let L=Q.update(B);if(G.defines.VSM_SAMPLES!==T.blurSamples)G.defines.VSM_SAMPLES=T.blurSamples,D.defines.VSM_SAMPLES=T.blurSamples,G.needsUpdate=!0,D.needsUpdate=!0;if(T.mapPass===null)T.mapPass=new dJ(Z.x,Z.y,{format:g9,type:J9});else if(T.mapPass.width!==T.map.width||T.mapPass.height!==T.map.height)T.mapPass.setSize(T.map.width,T.map.height);G.uniforms.shadow_pass.value=T.map.depthTexture,G.uniforms.resolution.value.set(T.map.width,T.map.height),G.uniforms.radius.value=T.radius,J.setRenderTarget(T.mapPass),J.clear(),J.renderBufferDirect(O,null,L,G,B,null),D.uniforms.shadow_pass.value=T.mapPass.texture,D.uniforms.resolution.value.set(T.map.width,T.map.height),D.uniforms.radius.value=T.radius,J.setRenderTarget(T.map),J.clear(),J.renderBufferDirect(O,null,L,D,B,null)}function A(T,O,L,y){let l=null,j=L.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(j!==void 0)l=j;else if(l=L.isPointLight===!0?X:Y,J.localClippingEnabled&&O.clipShadows===!0&&Array.isArray(O.clippingPlanes)&&O.clippingPlanes.length!==0||O.displacementMap&&O.displacementScale!==0||O.alphaMap&&O.alphaTest>0||O.map&&O.alphaTest>0||O.alphaToCoverage===!0){let p=l.uuid,t=O.uuid,P=U[p];if(P===void 0)P={},U[p]=P;let n=P[t];if(n===void 0)n=l.clone(),P[t]=n,O.addEventListener("dispose",_);l=n}if(l.visible=O.visible,l.wireframe=O.wireframe,y===G8)l.side=O.shadowSide!==null?O.shadowSide:O.side;else l.side=O.shadowSide!==null?O.shadowSide:N[O.side];if(l.alphaMap=O.alphaMap,l.alphaTest=O.alphaToCoverage===!0?0.5:O.alphaTest,l.map=O.map,l.clipShadows=O.clipShadows,l.clippingPlanes=O.clippingPlanes,l.clipIntersection=O.clipIntersection,l.displacementMap=O.displacementMap,l.displacementScale=O.displacementScale,l.displacementBias=O.displacementBias,l.wireframeLinewidth=O.wireframeLinewidth,l.linewidth=O.linewidth,L.isPointLight===!0&&l.isMeshDistanceMaterial===!0){let p=J.properties.get(l);p.light=L}return l}function z(T,O,L,y,l,j){if(T.visible===!1)return;if(T.layers.test(l)&&(T.isMesh||T.isLine||T.isPoints)){if((T.castShadow||T.receiveShadow&&j===G8)&&(!T.frustumCulled||T.intersectsFrustum(W))){T.modelViewMatrix.multiplyMatrices(L.matrixWorldInverse,T.matrixWorld);let P=Q.update(T),n=T.material;if(Array.isArray(n)){let o=P.groups;for(let h=0,Z0=o.length;h<Z0;h++){let d=o[h],a=n[d.materialIndex];if(a&&a.visible){let Q0=A(T,a,y,j);T.onBeforeShadow(J,T,O,L,P,Q0,d),J.renderBufferDirect(L,null,P,Q0,T,d),T.onAfterShadow(J,T,O,L,P,Q0,d)}}}else if(n.visible){let o=A(T,n,y,j);T.onBeforeShadow(J,T,O,L,P,o,null),J.renderBufferDirect(L,null,P,o,T,null),T.onAfterShadow(J,T,O,L,P,o,null)}}}let t=T.children;for(let P=0,n=t.length;P<n;P++)z(t[P],O,L,y,l,j)}function _(T){T.target.removeEventListener("dispose",_);for(let L in U){let y=U[L],l=T.target.uuid;if(l in y)y[l].dispose(),delete y[l]}}}function $G(J,Q){function $(){let C=!1,s=new EJ,u=null,W0=new EJ(0,0,0,0);return{setMask:function(Y0){if(u!==Y0&&!C)J.colorMask(Y0,Y0,Y0,Y0),u=Y0},setLocked:function(Y0){C=Y0},setClear:function(Y0,N0,_0,I0,F0){if(F0===!0)Y0*=I0,N0*=I0,_0*=I0;if(s.set(Y0,N0,_0,I0),W0.equals(s)===!1)J.clearColor(Y0,N0,_0,I0),W0.copy(s)},reset:function(){C=!1,u=null,W0.set(-1,0,0,0)}}}function W(){let C=!1,s=!1,u=null,W0=null,Y0=null;return{setReversed:function(N0){if(s!==N0){let _0=Q.get("EXT_clip_control");if(N0)_0.clipControlEXT(_0.LOWER_LEFT_EXT,_0.ZERO_TO_ONE_EXT);else _0.clipControlEXT(_0.LOWER_LEFT_EXT,_0.NEGATIVE_ONE_TO_ONE_EXT);s=N0;let I0=Y0;Y0=null,this.setClear(I0)}},getReversed:function(){return s},setTest:function(N0){if(N0)R0(J.DEPTH_TEST);else a0(J.DEPTH_TEST)},setMask:function(N0){if(u!==N0&&!C)J.depthMask(N0),u=N0},setFunc:function(N0){if(s)N0=hW[N0];if(W0!==N0){switch(N0){case HW:J.depthFunc(J.NEVER);break;case YW:J.depthFunc(J.ALWAYS);break;case XW:J.depthFunc(J.LESS);break;case z6:J.depthFunc(J.LEQUAL);break;case UW:J.depthFunc(J.EQUAL);break;case GW:J.depthFunc(J.GEQUAL);break;case NW:J.depthFunc(J.GREATER);break;case EW:J.depthFunc(J.NOTEQUAL);break;default:J.depthFunc(J.LEQUAL)}W0=N0}},setLocked:function(N0){C=N0},setClear:function(N0){if(Y0!==N0){if(Y0=N0,s)N0=1-N0;J.clearDepth(N0)}},reset:function(){C=!1,u=null,W0=null,Y0=null,s=!1}}}function Z(){let C=!1,s=null,u=null,W0=null,Y0=null,N0=null,_0=null,I0=null,F0=null;return{setTest:function(w0){if(!C)if(w0)R0(J.STENCIL_TEST);else a0(J.STENCIL_TEST)},setMask:function(w0){if(s!==w0&&!C)J.stencilMask(w0),s=w0},setFunc:function(w0,p0,D0){if(u!==w0||W0!==p0||Y0!==D0)J.stencilFunc(w0,p0,D0),u=w0,W0=p0,Y0=D0},setOp:function(w0,p0,D0){if(N0!==w0||_0!==p0||I0!==D0)J.stencilOp(w0,p0,D0),N0=w0,_0=p0,I0=D0},setLocked:function(w0){C=w0},setClear:function(w0){if(F0!==w0)J.clearStencil(w0),F0=w0},reset:function(){C=!1,s=null,u=null,W0=null,Y0=null,N0=null,_0=null,I0=null,F0=null}}}let K=new $,H=new W,Y=new Z,X={},U=new WeakMap,q={},N={},G={},D=new WeakMap,k=[],B=null,E=!1,F=null,I=null,A=null,z=null,_=null,T=null,O=null,L=new d0(0,0,0),y=0,l=!1,j=null,p=null,t=null,P=null,n=null,o=J.getParameter(J.MAX_COMBINED_TEXTURE_IMAGE_UNITS),h=!1,Z0=0,d=J.getParameter(J.VERSION);if(d.indexOf("WebGL")!==-1)Z0=parseFloat(/^WebGL (\d)/.exec(d)[1]),h=Z0>=1;else if(d.indexOf("OpenGL ES")!==-1)Z0=parseFloat(/^OpenGL ES (\d)/.exec(d)[1]),h=Z0>=2;let a=null,Q0={},M0=J.getParameter(J.SCISSOR_BOX),i=J.getParameter(J.VIEWPORT),$0=new EJ().fromArray(M0),k0=new EJ().fromArray(i);function A0(C,s,u,W0){let Y0=new Uint8Array(4),N0=J.createTexture();J.bindTexture(C,N0),J.texParameteri(C,J.TEXTURE_MIN_FILTER,J.NEAREST),J.texParameteri(C,J.TEXTURE_MAG_FILTER,J.NEAREST);for(let _0=0;_0<u;_0++)if(C===J.TEXTURE_3D||C===J.TEXTURE_2D_ARRAY)J.texImage3D(s,0,J.RGBA,1,1,W0,0,J.RGBA,J.UNSIGNED_BYTE,Y0);else J.texImage2D(s+_0,0,J.RGBA,1,1,0,J.RGBA,J.UNSIGNED_BYTE,Y0);return N0}let P0={};P0[J.TEXTURE_2D]=A0(J.TEXTURE_2D,J.TEXTURE_2D,1),P0[J.TEXTURE_CUBE_MAP]=A0(J.TEXTURE_CUBE_MAP,J.TEXTURE_CUBE_MAP_POSITIVE_X,6),P0[J.TEXTURE_2D_ARRAY]=A0(J.TEXTURE_2D_ARRAY,J.TEXTURE_2D_ARRAY,1,1),P0[J.TEXTURE_3D]=A0(J.TEXTURE_3D,J.TEXTURE_3D,1,1),K.setClear(0,0,0,1),H.setClear(1),Y.setClear(0),R0(J.DEPTH_TEST),H.setFunc(z6),zJ(!1),J0(k6),R0(J.CULL_FACE),GJ(b9);function R0(C){if(q[C]!==!0)J.enable(C),q[C]=!0}function a0(C){if(q[C]!==!1)J.disable(C),q[C]=!1}function g0(C,s){if(G[C]!==s){if(J.bindFramebuffer(C,s),G[C]=s,C===J.DRAW_FRAMEBUFFER)G[J.FRAMEBUFFER]=s;if(C===J.FRAMEBUFFER)G[J.DRAW_FRAMEBUFFER]=s;return!0}return!1}function f0(C,s){let u=k,W0=!1;if(C){if(u=D.get(s),u===void 0)u=[],D.set(s,u);let Y0=C.textures;if(u.length!==Y0.length||u[0]!==J.COLOR_ATTACHMENT0){for(let N0=0,_0=Y0.length;N0<_0;N0++)u[N0]=J.COLOR_ATTACHMENT0+N0;u.length=Y0.length,W0=!0}}else if(u[0]!==J.BACK)u[0]=J.BACK,W0=!0;if(W0)J.drawBuffers(u)}function $J(C){if(B!==C)return J.useProgram(C),B=C,!0;return!1}let l0={[E8]:J.FUNC_ADD,[m$]:J.FUNC_SUBTRACT,[l$]:J.FUNC_REVERSE_SUBTRACT};l0[d$]=J.MIN,l0[u$]=J.MAX;let XJ={[c$]:J.ZERO,[n$]:J.ONE,[s$]:J.SRC_COLOR,[o$]:J.SRC_ALPHA,[QW]:J.SRC_ALPHA_SATURATE,[e$]:J.DST_COLOR,[r$]:J.DST_ALPHA,[i$]:J.ONE_MINUS_SRC_COLOR,[a$]:J.ONE_MINUS_SRC_ALPHA,[JW]:J.ONE_MINUS_DST_COLOR,[t$]:J.ONE_MINUS_DST_ALPHA,[$W]:J.CONSTANT_COLOR,[WW]:J.ONE_MINUS_CONSTANT_COLOR,[ZW]:J.CONSTANT_ALPHA,[KW]:J.ONE_MINUS_CONSTANT_ALPHA};function GJ(C,s,u,W0,Y0,N0,_0,I0,F0,w0){if(C===b9){if(E===!0)a0(J.BLEND),E=!1;return}if(E===!1)R0(J.BLEND),E=!0;if(C!==p$){if(C!==F||w0!==l){if(I!==E8||_!==E8)J.blendEquation(J.FUNC_ADD),I=E8,_=E8;if(w0)switch(C){case P8:J.blendFuncSeparate(J.ONE,J.ONE_MINUS_SRC_ALPHA,J.ONE,J.ONE_MINUS_SRC_ALPHA);break;case L6:J.blendFunc(J.ONE,J.ONE);break;case V6:J.blendFuncSeparate(J.ZERO,J.ONE_MINUS_SRC_COLOR,J.ZERO,J.ONE);break;case B6:J.blendFuncSeparate(J.DST_COLOR,J.ONE_MINUS_SRC_ALPHA,J.ZERO,J.ONE);break;default:v0("WebGLState: Invalid blending: ",C);break}else switch(C){case P8:J.blendFuncSeparate(J.SRC_ALPHA,J.ONE_MINUS_SRC_ALPHA,J.ONE,J.ONE_MINUS_SRC_ALPHA);break;case L6:J.blendFuncSeparate(J.SRC_ALPHA,J.ONE,J.ONE,J.ONE);break;case V6:v0("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case B6:v0("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:v0("WebGLState: Invalid blending: ",C);break}A=null,z=null,T=null,O=null,L.set(0,0,0),y=0,F=C,l=w0}return}if(Y0=Y0||s,N0=N0||u,_0=_0||W0,s!==I||Y0!==_)J.blendEquationSeparate(l0[s],l0[Y0]),I=s,_=Y0;if(u!==A||W0!==z||N0!==T||_0!==O)J.blendFuncSeparate(XJ[u],XJ[W0],XJ[N0],XJ[_0]),A=u,z=W0,T=N0,O=_0;if(I0.equals(L)===!1||F0!==y)J.blendColor(I0.r,I0.g,I0.b,F0),L.copy(I0),y=F0;F=C,l=!1}function ZJ(C,s){C.side===tJ?a0(J.CULL_FACE):R0(J.CULL_FACE);let u=C.side===vJ;if(s)u=!u;zJ(u),C.blending===P8&&C.transparent===!1?GJ(b9):GJ(C.blending,C.blendEquation,C.blendSrc,C.blendDst,C.blendEquationAlpha,C.blendSrcAlpha,C.blendDstAlpha,C.blendColor,C.blendAlpha,C.premultipliedAlpha),H.setFunc(C.depthFunc),H.setTest(C.depthTest),H.setMask(C.depthWrite),K.setMask(C.colorWrite);let W0=C.stencilWrite;if(Y.setTest(W0),W0)Y.setMask(C.stencilWriteMask),Y.setFunc(C.stencilFunc,C.stencilRef,C.stencilFuncMask),Y.setOp(C.stencilFail,C.stencilZFail,C.stencilZPass);j0(C.polygonOffset,C.polygonOffsetFactor,C.polygonOffsetUnits),C.alphaToCoverage===!0?R0(J.SAMPLE_ALPHA_TO_COVERAGE):a0(J.SAMPLE_ALPHA_TO_COVERAGE)}function zJ(C){if(j!==C){if(C)J.frontFace(J.CW);else J.frontFace(J.CCW);j=C}}function J0(C){if(C!==b$){if(R0(J.CULL_FACE),C!==p)if(C===k6)J.cullFace(J.BACK);else if(C===x$)J.cullFace(J.FRONT);else J.cullFace(J.FRONT_AND_BACK)}else a0(J.CULL_FACE);p=C}function C0(C){if(C!==t){if(h)J.lineWidth(C);t=C}}function j0(C,s,u){if(C){if(R0(J.POLYGON_OFFSET_FILL),P!==s||n!==u){if(P=s,n=u,H.getReversed())s=-s,u=-u;J.polygonOffset(s,u)}}else a0(J.POLYGON_OFFSET_FILL)}function h0(C){if(C)R0(J.SCISSOR_TEST);else a0(J.SCISSOR_TEST)}function i0(C){if(C===void 0)C=J.TEXTURE0+o-1;if(a!==C)J.activeTexture(C),a=C}function S(C,s,u){if(u===void 0)if(a===null)u=J.TEXTURE0+o-1;else u=a;let W0=Q0[u];if(W0===void 0)W0={type:void 0,texture:void 0},Q0[u]=W0;if(W0.type!==C||W0.texture!==s){if(a!==u)J.activeTexture(u),a=u;J.bindTexture(C,s||P0[C]),W0.type=C,W0.texture=s}}function SJ(){let C=Q0[a];if(C!==void 0&&C.type!==void 0)J.bindTexture(C.type,null),C.type=void 0,C.texture=void 0}function r0(){try{J.compressedTexImage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function qJ(){try{J.compressedTexImage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function E0(){try{J.texSubImage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function t0(){try{J.texSubImage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function T0(){try{J.compressedTexSubImage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function y0(){try{J.compressedTexSubImage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function OJ(){try{J.texStorage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function V(){try{J.texStorage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function R(){try{J.texImage2D(...arguments)}catch(C){v0("WebGLState:",C)}}function v(){try{J.texImage3D(...arguments)}catch(C){v0("WebGLState:",C)}}function e(C){if(N[C]!==void 0)return N[C];else return J.getParameter(C)}function r(C,s){if(N[C]!==s)J.pixelStorei(C,s),N[C]=s}function K0(C){if($0.equals(C)===!1)J.scissor(C.x,C.y,C.z,C.w),$0.copy(C)}function X0(C){if(k0.equals(C)===!1)J.viewport(C.x,C.y,C.z,C.w),k0.copy(C)}function m(C,s){let u=U.get(s);if(u===void 0)u=new WeakMap,U.set(s,u);let W0=u.get(C);if(W0===void 0)W0=J.getUniformBlockIndex(s,C.name),J.uniformBlockBinding(s,W0,W0),u.set(C,W0)}function c(C,s,u){let Y0=U.get(s).get(C);if(X[Y0]!==u)J.bindBufferBase(J.UNIFORM_BUFFER,Y0,u),X[Y0]=u}function H0(){J.disable(J.BLEND),J.disable(J.CULL_FACE),J.disable(J.DEPTH_TEST),J.disable(J.POLYGON_OFFSET_FILL),J.disable(J.SCISSOR_TEST),J.disable(J.STENCIL_TEST),J.disable(J.SAMPLE_ALPHA_TO_COVERAGE),J.blendEquation(J.FUNC_ADD),J.blendFunc(J.ONE,J.ZERO),J.blendFuncSeparate(J.ONE,J.ZERO,J.ONE,J.ZERO),J.blendColor(0,0,0,0),J.colorMask(!0,!0,!0,!0),J.clearColor(0,0,0,0),J.depthMask(!0),J.depthFunc(J.LESS),H.setReversed(!1),J.clearDepth(1),J.stencilMask(4294967295),J.stencilFunc(J.ALWAYS,0,4294967295),J.stencilOp(J.KEEP,J.KEEP,J.KEEP),J.clearStencil(0),J.cullFace(J.BACK),J.frontFace(J.CCW),J.polygonOffset(0,0),J.activeTexture(J.TEXTURE0),J.bindFramebuffer(J.FRAMEBUFFER,null),J.bindFramebuffer(J.DRAW_FRAMEBUFFER,null),J.bindFramebuffer(J.READ_FRAMEBUFFER,null),J.useProgram(null),J.lineWidth(1),J.scissor(0,0,J.canvas.width,J.canvas.height),J.viewport(0,0,J.canvas.width,J.canvas.height),J.pixelStorei(J.PACK_ALIGNMENT,4),J.pixelStorei(J.UNPACK_ALIGNMENT,4),J.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,!1),J.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),J.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,J.BROWSER_DEFAULT_WEBGL),J.pixelStorei(J.PACK_ROW_LENGTH,0),J.pixelStorei(J.PACK_SKIP_PIXELS,0),J.pixelStorei(J.PACK_SKIP_ROWS,0),J.pixelStorei(J.UNPACK_ROW_LENGTH,0),J.pixelStorei(J.UNPACK_IMAGE_HEIGHT,0),J.pixelStorei(J.UNPACK_SKIP_PIXELS,0),J.pixelStorei(J.UNPACK_SKIP_ROWS,0),J.pixelStorei(J.UNPACK_SKIP_IMAGES,0),q={},N={},a=null,Q0={},G={},X={},D=new WeakMap,k=[],B=null,E=!1,F=null,I=null,A=null,z=null,_=null,T=null,O=null,L=new d0(0,0,0),y=0,l=!1,j=null,p=null,t=null,P=null,n=null,$0.set(0,0,J.canvas.width,J.canvas.height),k0.set(0,0,J.canvas.width,J.canvas.height),K.reset(),H.reset(),Y.reset()}return{buffers:{color:K,depth:H,stencil:Y},enable:R0,disable:a0,bindFramebuffer:g0,drawBuffers:f0,useProgram:$J,setBlending:GJ,setMaterial:ZJ,setFlipSided:zJ,setCullFace:J0,setLineWidth:C0,setPolygonOffset:j0,setScissorTest:h0,activeTexture:i0,bindTexture:S,unbindTexture:SJ,compressedTexImage2D:r0,compressedTexImage3D:qJ,texImage2D:R,texImage3D:v,pixelStorei:r,getParameter:e,updateUBOMapping:m,uniformBlockBinding:c,texStorage2D:OJ,texStorage3D:V,texSubImage2D:E0,texSubImage3D:t0,compressedTexSubImage2D:T0,compressedTexSubImage3D:y0,scissor:K0,viewport:X0,reset:H0}}function WG(J,Q,$,W,Z,K,H){let Y=Q.has("WEBGL_multisampled_render_to_texture")?Q.get("WEBGL_multisampled_render_to_texture"):null,X=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),U=new JJ,q=new WeakMap,N=new Set,G,D=new WeakMap,k=new Set,B=new FinalizationRegistry((V)=>k.delete(V)),E=!1;try{E=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch(V){}function F(V,R){return E?new OffscreenCanvas(V,R):A8("canvas")}function I(V,R,v){let e=1,r=OJ(V);if(r.width>v||r.height>v)e=v/Math.max(r.width,r.height);if(e<1)if(typeof HTMLImageElement<"u"&&V instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&V instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&V instanceof ImageBitmap||typeof VideoFrame<"u"&&V instanceof VideoFrame){let K0=Math.floor(e*r.width),X0=Math.floor(e*r.height);if(G===void 0)G=F(K0,X0);let m=R?F(K0,X0):G;return m.width=K0,m.height=X0,m.getContext("2d").drawImage(V,0,0,K0,X0),S0("WebGLRenderer: Texture has been resized from ("+r.width+"x"+r.height+") to ("+K0+"x"+X0+")."),m}else{if("data"in V)S0("WebGLRenderer: Image in DataTexture is too big ("+r.width+"x"+r.height+").");return V}return V}function A(V){return V.generateMipmaps}function z(V){J.generateMipmap(V)}function _(V){if(V.isWebGLCubeRenderTarget)return J.TEXTURE_CUBE_MAP;if(V.isWebGL3DRenderTarget)return J.TEXTURE_3D;if(V.isWebGLArrayRenderTarget||V.isCompressedArrayTexture)return J.TEXTURE_2D_ARRAY;return J.TEXTURE_2D}function T(V,R,v,e,r,K0=!1){if(V!==null){if(J[V]!==void 0)return J[V];S0("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+V+"'")}let X0;if(e){if(X0=Q.get("EXT_texture_norm16"),!X0)S0("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension")}let m=R;if(R===J.RED){if(v===J.FLOAT)m=J.R32F;if(v===J.HALF_FLOAT)m=J.R16F;if(v===J.UNSIGNED_BYTE)m=J.R8;if(v===J.UNSIGNED_SHORT&&X0)m=X0.R16_EXT;if(v===J.SHORT&&X0)m=X0.R16_SNORM_EXT}if(R===J.RED_INTEGER){if(v===J.UNSIGNED_BYTE)m=J.R8UI;if(v===J.UNSIGNED_SHORT)m=J.R16UI;if(v===J.UNSIGNED_INT)m=J.R32UI;if(v===J.BYTE)m=J.R8I;if(v===J.SHORT)m=J.R16I;if(v===J.INT)m=J.R32I}if(R===J.RG){if(v===J.FLOAT)m=J.RG32F;if(v===J.HALF_FLOAT)m=J.RG16F;if(v===J.UNSIGNED_BYTE)m=J.RG8;if(v===J.UNSIGNED_SHORT&&X0)m=X0.RG16_EXT;if(v===J.SHORT&&X0)m=X0.RG16_SNORM_EXT}if(R===J.RG_INTEGER){if(v===J.UNSIGNED_BYTE)m=J.RG8UI;if(v===J.UNSIGNED_SHORT)m=J.RG16UI;if(v===J.UNSIGNED_INT)m=J.RG32UI;if(v===J.BYTE)m=J.RG8I;if(v===J.SHORT)m=J.RG16I;if(v===J.INT)m=J.RG32I}if(R===J.RGB_INTEGER){if(v===J.UNSIGNED_BYTE)m=J.RGB8UI;if(v===J.UNSIGNED_SHORT)m=J.RGB16UI;if(v===J.UNSIGNED_INT)m=J.RGB32UI;if(v===J.BYTE)m=J.RGB8I;if(v===J.SHORT)m=J.RGB16I;if(v===J.INT)m=J.RGB32I}if(R===J.RGBA_INTEGER){if(v===J.UNSIGNED_BYTE)m=J.RGBA8UI;if(v===J.UNSIGNED_SHORT)m=J.RGBA16UI;if(v===J.UNSIGNED_INT)m=J.RGBA32UI;if(v===J.BYTE)m=J.RGBA8I;if(v===J.SHORT)m=J.RGBA16I;if(v===J.INT)m=J.RGBA32I}if(R===J.RGB){if(v===J.UNSIGNED_SHORT&&X0)m=X0.RGB16_EXT;if(v===J.SHORT&&X0)m=X0.RGB16_SNORM_EXT;if(v===J.UNSIGNED_INT_5_9_9_9_REV)m=J.RGB9_E5;if(v===J.UNSIGNED_INT_10F_11F_11F_REV)m=J.R11F_G11F_B10F}if(R===J.RGBA){let c=K0?DQ:n0.getTransfer(r);if(v===J.FLOAT)m=J.RGBA32F;if(v===J.HALF_FLOAT)m=J.RGBA16F;if(v===J.UNSIGNED_BYTE)m=c===HJ?J.SRGB8_ALPHA8:J.RGBA8;if(v===J.UNSIGNED_SHORT&&X0)m=X0.RGBA16_EXT;if(v===J.SHORT&&X0)m=X0.RGBA16_SNORM_EXT;if(v===J.UNSIGNED_SHORT_4_4_4_4)m=J.RGBA4;if(v===J.UNSIGNED_SHORT_5_5_5_1)m=J.RGB5_A1}if(m===J.R16F||m===J.R32F||m===J.RG16F||m===J.RG32F||m===J.RGBA16F||m===J.RGBA32F)Q.get("EXT_color_buffer_float");return m}function O(V,R){let v;if(V){if(R===null||R===_9||R===x9)v=J.DEPTH24_STENCIL8;else if(R===N9)v=J.DEPTH32F_STENCIL8;else if(R===T8)v=J.DEPTH24_STENCIL8,S0("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")}else if(R===null||R===_9||R===x9)v=J.DEPTH_COMPONENT24;else if(R===N9)v=J.DEPTH_COMPONENT32F;else if(R===T8)v=J.DEPTH_COMPONENT16;return v}function L(V,R){if(A(V)===!0||V.isFramebufferTexture&&V.minFilter!==I9&&V.minFilter!==lJ)return Math.log2(Math.max(R.width,R.height))+1;else if(V.mipmaps.length>0)return V.mipmaps.length;else if(V.isCompressedTexture&&Array.isArray(V.image))return R.mipmaps.length;else return 1}function y(V){let R=new WeakRef(V);W.get(V).__ref=R,k.add(R),B.register(V,R,R)}function l(V){let R=W.get(V).__ref;if(R===void 0)return;k.delete(R),B.unregister(R)}function j(V){t(V.target)}function p(V){P(V.target)}function t(V){if(V.removeEventListener("dispose",j),l(V),o(V),V.isVideoTexture)q.delete(V);if(V.isHTMLTexture)N.delete(V)}function P(V){V.removeEventListener("dispose",p),l(V),Z0(V)}function n(){for(let V of k){let R=V.deref();if(R===void 0)continue;if(R.isRenderTarget===!0)P(R);else t(R)}k.clear(),N.clear()}function o(V){let R=W.get(V);if(R.__webglInit===void 0)return;let v=V.source,e=D.get(v);if(e){let r=e[R.__cacheKey];if(r.usedTimes--,r.usedTimes===0)h(V);if(Object.keys(e).length===0)D.delete(v)}W.remove(V)}function h(V){let R=W.get(V);J.deleteTexture(R.__webglTexture);let v=V.source,e=D.get(v);delete e[R.__cacheKey],H.memory.textures--}function Z0(V){let R=W.get(V);if(R.__depthDisposeCallback)R.__depthDisposeCallback();let v=V.depthTexture;if(v&&v.renderTarget===V)t(v);if(V.isWebGLCubeRenderTarget)for(let r=0;r<6;r++){if(Array.isArray(R.__webglFramebuffer[r]))for(let K0=0;K0<R.__webglFramebuffer[r].length;K0++)J.deleteFramebuffer(R.__webglFramebuffer[r][K0]);else J.deleteFramebuffer(R.__webglFramebuffer[r]);if(R.__webglDepthbuffer)J.deleteRenderbuffer(R.__webglDepthbuffer[r])}else{if(Array.isArray(R.__webglFramebuffer))for(let r=0;r<R.__webglFramebuffer.length;r++)J.deleteFramebuffer(R.__webglFramebuffer[r]);else J.deleteFramebuffer(R.__webglFramebuffer);if(R.__webglDepthbuffer)J.deleteRenderbuffer(R.__webglDepthbuffer);if(R.__webglMultisampledFramebuffer)J.deleteFramebuffer(R.__webglMultisampledFramebuffer);if(R.__webglColorRenderbuffer){for(let r=0;r<R.__webglColorRenderbuffer.length;r++)if(R.__webglColorRenderbuffer[r])J.deleteRenderbuffer(R.__webglColorRenderbuffer[r])}if(R.__webglDepthRenderbuffer)J.deleteRenderbuffer(R.__webglDepthRenderbuffer)}let e=V.textures;for(let r=0,K0=e.length;r<K0;r++){let X0=W.get(e[r]);if(X0.__webglTexture)J.deleteTexture(X0.__webglTexture),H.memory.textures--;W.remove(e[r])}W.remove(V)}let d=0;function a(){d=0}function Q0(){return d}function M0(V){d=V}function i(){let V=d;if(V>=Z.maxTextures)S0("WebGLTextures: Trying to use "+(V+1)+" texture units while this GPU supports only "+Z.maxTextures);return d+=1,V}function $0(V){let R=[];return R.push(V.wrapS),R.push(V.wrapT),R.push(V.wrapR||0),R.push(V.magFilter),R.push(V.minFilter),R.push(V.anisotropy),R.push(V.internalFormat),R.push(V.format),R.push(V.type),R.push(V.generateMipmaps),R.push(V.mipmapsAutoUpdate),R.push(V.premultiplyAlpha),R.push(V.flipY),R.push(V.unpackAlignment),R.push(V.colorSpace),R.join()}function k0(V,R){let v=W.get(V);if(V.isVideoTexture)T0(V);if(V.isRenderTargetTexture===!1&&V.isExternalTexture!==!0&&V.version>0&&v.__version!==V.version){let e=V.image;if(e===null)S0("WebGLRenderer: Texture marked for update but no image data found.");else if(e.complete===!1)S0("WebGLRenderer: Texture marked for update but image is incomplete");else{ZJ(v,V,R);return}}else if(V.isExternalTexture)v.__webglTexture=V.sourceTexture?V.sourceTexture:null;$.bindTexture(J.TEXTURE_2D,v.__webglTexture,J.TEXTURE0+R)}function A0(V,R){let v=W.get(V);if(V.isRenderTargetTexture===!1&&V.version>0&&v.__version!==V.version){ZJ(v,V,R);return}else if(V.isExternalTexture)v.__webglTexture=V.sourceTexture?V.sourceTexture:null;$.bindTexture(J.TEXTURE_2D_ARRAY,v.__webglTexture,J.TEXTURE0+R)}function P0(V,R){let v=W.get(V);if(V.isRenderTargetTexture===!1&&V.version>0&&v.__version!==V.version){ZJ(v,V,R);return}$.bindTexture(J.TEXTURE_3D,v.__webglTexture,J.TEXTURE0+R)}function R0(V,R){let v=W.get(V);if(V.version>0&&v.__version!==V.version){zJ(v,V,R);return}$.bindTexture(J.TEXTURE_CUBE_MAP,v.__webglTexture,J.TEXTURE0+R)}let a0={[OW]:J.REPEAT,[L7]:J.CLAMP_TO_EDGE,[RW]:J.MIRRORED_REPEAT},g0={[I9]:J.NEAREST,[MW]:J.NEAREST_MIPMAP_NEAREST,[w8]:J.NEAREST_MIPMAP_LINEAR,[lJ]:J.LINEAR,[V7]:J.LINEAR_MIPMAP_NEAREST,[A9]:J.LINEAR_MIPMAP_LINEAR},f0={[CW]:J.NEVER,[MQ]:J.ALWAYS,[wW]:J.LESS,[OQ]:J.LEQUAL,[TW]:J.EQUAL,[RQ]:J.GEQUAL,[SW]:J.GREATER,[jW]:J.NOTEQUAL};function $J(V,R){if(R.type===N9&&Q.has("OES_texture_float_linear")===!1&&(R.magFilter===lJ||R.magFilter===V7||R.magFilter===w8||R.magFilter===A9||R.minFilter===lJ||R.minFilter===V7||R.minFilter===w8||R.minFilter===A9))S0("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.");if(J.texParameteri(V,J.TEXTURE_WRAP_S,a0[R.wrapS]),J.texParameteri(V,J.TEXTURE_WRAP_T,a0[R.wrapT]),V===J.TEXTURE_3D||V===J.TEXTURE_2D_ARRAY)J.texParameteri(V,J.TEXTURE_WRAP_R,a0[R.wrapR]);if(J.texParameteri(V,J.TEXTURE_MAG_FILTER,g0[R.magFilter]),J.texParameteri(V,J.TEXTURE_MIN_FILTER,g0[R.minFilter]),R.compareFunction)J.texParameteri(V,J.TEXTURE_COMPARE_MODE,J.COMPARE_REF_TO_TEXTURE),J.texParameteri(V,J.TEXTURE_COMPARE_FUNC,f0[R.compareFunction]);if(Q.has("EXT_texture_filter_anisotropic")===!0){if(R.magFilter===I9)return;if(R.minFilter!==w8&&R.minFilter!==A9)return;if(R.type===N9&&Q.has("OES_texture_float_linear")===!1)return;if(R.anisotropy>1||W.get(R).__currentAnisotropy){let v=Q.get("EXT_texture_filter_anisotropic");J.texParameterf(V,v.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(R.anisotropy,Z.getMaxAnisotropy())),W.get(R).__currentAnisotropy=R.anisotropy}}}function l0(V,R){let v=!1;if(V.__webglInit===void 0)V.__webglInit=!0,R.addEventListener("dispose",j),y(R);let e=R.source,r=D.get(e);if(r===void 0)r={},D.set(e,r);let K0=$0(R);if(K0!==V.__cacheKey){if(r[K0]===void 0)r[K0]={texture:J.createTexture(),usedTimes:0},H.memory.textures++,v=!0;r[K0].usedTimes++;let X0=r[V.__cacheKey];if(X0!==void 0){if(r[V.__cacheKey].usedTimes--,X0.usedTimes===0)h(R)}V.__cacheKey=K0,V.__webglTexture=r[K0].texture}return v}function XJ(V,R,v){return Math.floor(Math.floor(V/v)/R)}function GJ(V,R,v,e){let K0=V.updateRanges;if(K0.length===0)$.texSubImage2D(J.TEXTURE_2D,0,0,0,R.width,R.height,v,e,R.data);else{K0.sort((C,s)=>C.start-s.start);let X0=0;for(let C=1;C<K0.length;C++){let s=K0[X0],u=K0[C],W0=s.start+s.count,Y0=XJ(u.start,R.width,4),N0=XJ(s.start,R.width,4);if(u.start<=W0+1&&Y0===N0&&XJ(u.start+u.count-1,R.width,4)===Y0)s.count=Math.max(s.count,u.start+u.count-s.start);else++X0,K0[X0]=u}K0.length=X0+1;let m=$.getParameter(J.UNPACK_ROW_LENGTH),c=$.getParameter(J.UNPACK_SKIP_PIXELS),H0=$.getParameter(J.UNPACK_SKIP_ROWS);$.pixelStorei(J.UNPACK_ROW_LENGTH,R.width);for(let C=0,s=K0.length;C<s;C++){let u=K0[C],W0=Math.floor(u.start/4),Y0=Math.ceil(u.count/4),N0=W0%R.width,_0=Math.floor(W0/R.width),I0=Y0,F0=1;$.pixelStorei(J.UNPACK_SKIP_PIXELS,N0),$.pixelStorei(J.UNPACK_SKIP_ROWS,_0),$.texSubImage2D(J.TEXTURE_2D,0,N0,_0,I0,1,v,e,R.data)}V.clearUpdateRanges(),$.pixelStorei(J.UNPACK_ROW_LENGTH,m),$.pixelStorei(J.UNPACK_SKIP_PIXELS,c),$.pixelStorei(J.UNPACK_SKIP_ROWS,H0)}}function ZJ(V,R,v){let e=J.TEXTURE_2D;if(R.isDataArrayTexture||R.isCompressedArrayTexture)e=J.TEXTURE_2D_ARRAY;if(R.isData3DTexture)e=J.TEXTURE_3D;let r=l0(V,R),K0=R.source;$.bindTexture(e,V.__webglTexture,J.TEXTURE0+v);let X0=W.get(K0);if(K0.version!==X0.__version||r===!0){if($.activeTexture(J.TEXTURE0+v),(typeof ImageBitmap<"u"&&R.image instanceof ImageBitmap)===!1){let F0=n0.getPrimaries(n0.workingColorSpace),w0=R.colorSpace===p9?null:n0.getPrimaries(R.colorSpace),p0=R.colorSpace===p9||F0===w0?J.NONE:J.BROWSER_DEFAULT_WEBGL;$.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,R.flipY),$.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,R.premultiplyAlpha),$.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,p0)}$.pixelStorei(J.UNPACK_ALIGNMENT,R.unpackAlignment);let c=I(R.image,!1,Z.maxTextureSize);c=y0(R,c);let H0=K.convert(R.format,R.colorSpace),C=K.convert(R.type),s=T(R.internalFormat,H0,C,R.normalized,R.colorSpace,R.isVideoTexture);$J(e,R);let u,W0=R.mipmaps,Y0=R.isVideoTexture!==!0,N0=X0.__version===void 0||r===!0,_0=K0.dataReady,I0=L(R,c);if(R.isDepthTexture){if(s=O(R.format===P9,R.type),N0)if(Y0)$.texStorage2D(J.TEXTURE_2D,1,s,c.width,c.height);else $.texImage2D(J.TEXTURE_2D,0,s,c.width,c.height,0,H0,C,null)}else if(R.isDataTexture)if(W0.length>0){if(Y0&&N0)$.texStorage2D(J.TEXTURE_2D,I0,s,W0[0].width,W0[0].height);for(let F0=0,w0=W0.length;F0<w0;F0++)if(u=W0[F0],Y0){if(_0)$.texSubImage2D(J.TEXTURE_2D,F0,0,0,u.width,u.height,H0,C,u.data)}else $.texImage2D(J.TEXTURE_2D,F0,s,u.width,u.height,0,H0,C,u.data);R.generateMipmaps=!1}else if(Y0){if(N0)$.texStorage2D(J.TEXTURE_2D,I0,s,c.width,c.height);if(_0)GJ(R,c,H0,C)}else $.texImage2D(J.TEXTURE_2D,0,s,c.width,c.height,0,H0,C,c.data);else if(R.isCompressedTexture)if(R.isCompressedArrayTexture){if(Y0&&N0)$.texStorage3D(J.TEXTURE_2D_ARRAY,I0,s,W0[0].width,W0[0].height,c.depth);for(let F0=0,w0=W0.length;F0<w0;F0++)if(u=W0[F0],R.format!==E9)if(H0!==null)if(Y0){if(_0)if(R.layerUpdates.size>0){let p0=sQ(u.width,u.height,R.format,R.type);for(let D0 of R.layerUpdates){let WJ=u.data.subarray(D0*p0/u.data.BYTES_PER_ELEMENT,(D0+1)*p0/u.data.BYTES_PER_ELEMENT);$.compressedTexSubImage3D(J.TEXTURE_2D_ARRAY,F0,0,0,D0,u.width,u.height,1,H0,WJ)}}else $.compressedTexSubImage3D(J.TEXTURE_2D_ARRAY,F0,0,0,0,u.width,u.height,c.depth,H0,u.data)}else $.compressedTexImage3D(J.TEXTURE_2D_ARRAY,F0,s,u.width,u.height,c.depth,0,u.data,0,0);else S0("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else if(Y0){if(_0)$.texSubImage3D(J.TEXTURE_2D_ARRAY,F0,0,0,0,u.width,u.height,c.depth,H0,C,u.data)}else $.texImage3D(J.TEXTURE_2D_ARRAY,F0,s,u.width,u.height,c.depth,0,H0,C,u.data);if(R.layerUpdates.size>0)R.clearLayerUpdates()}else{if(Y0&&N0)$.texStorage2D(J.TEXTURE_2D,I0,s,W0[0].width,W0[0].height);for(let F0=0,w0=W0.length;F0<w0;F0++)if(u=W0[F0],R.format!==E9)if(H0!==null)if(Y0){if(_0)$.compressedTexSubImage2D(J.TEXTURE_2D,F0,0,0,u.width,u.height,H0,u.data)}else $.compressedTexImage2D(J.TEXTURE_2D,F0,s,u.width,u.height,0,u.data);else S0("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else if(Y0){if(_0)$.texSubImage2D(J.TEXTURE_2D,F0,0,0,u.width,u.height,H0,C,u.data)}else $.texImage2D(J.TEXTURE_2D,F0,s,u.width,u.height,0,H0,C,u.data)}else if(R.isDataArrayTexture)if(Y0){if(N0)$.texStorage3D(J.TEXTURE_2D_ARRAY,I0,s,c.width,c.height,c.depth);if(_0)if(R.layerUpdates.size>0){let F0=sQ(c.width,c.height,R.format,R.type);for(let w0 of R.layerUpdates){let p0=c.data.subarray(w0*F0/c.data.BYTES_PER_ELEMENT,(w0+1)*F0/c.data.BYTES_PER_ELEMENT);$.texSubImage3D(J.TEXTURE_2D_ARRAY,0,0,0,w0,c.width,c.height,1,H0,C,p0)}R.clearLayerUpdates()}else $.texSubImage3D(J.TEXTURE_2D_ARRAY,0,0,0,0,c.width,c.height,c.depth,H0,C,c.data)}else $.texImage3D(J.TEXTURE_2D_ARRAY,0,s,c.width,c.height,c.depth,0,H0,C,c.data);else if(R.isData3DTexture)if(Y0){if(N0)$.texStorage3D(J.TEXTURE_3D,I0,s,c.width,c.height,c.depth);if(_0)$.texSubImage3D(J.TEXTURE_3D,0,0,0,0,c.width,c.height,c.depth,H0,C,c.data)}else $.texImage3D(J.TEXTURE_3D,0,s,c.width,c.height,c.depth,0,H0,C,c.data);else if(R.isFramebufferTexture){if(N0)if(Y0)$.texStorage2D(J.TEXTURE_2D,I0,s,c.width,c.height);else{let{width:F0,height:w0}=c;for(let p0=0;p0<I0;p0++)$.texImage2D(J.TEXTURE_2D,p0,s,F0,w0,0,H0,C,null),F0>>=1,w0>>=1}}else if(R.isHTMLTexture){if("texElementImage2D"in J){let F0=J.canvas;if(!F0.hasAttribute("layoutsubtree"))F0.setAttribute("layoutsubtree","true");if(c.parentNode!==F0){F0.appendChild(c),N.add(R),F0.onpaint=(w0)=>{let p0=w0.changedElements;for(let D0 of N)if(p0.includes(D0.image))D0.needsUpdate=!0},F0.requestPaint();return}if(J.texElementImage2D.length===3)J.texElementImage2D(J.TEXTURE_2D,J.RGBA8,c);else{let{RGBA:p0,RGBA:D0,UNSIGNED_BYTE:WJ}=J;J.texElementImage2D(J.TEXTURE_2D,0,p0,D0,WJ,c)}J.texParameteri(J.TEXTURE_2D,J.TEXTURE_MIN_FILTER,J.LINEAR),J.texParameteri(J.TEXTURE_2D,J.TEXTURE_WRAP_S,J.CLAMP_TO_EDGE),J.texParameteri(J.TEXTURE_2D,J.TEXTURE_WRAP_T,J.CLAMP_TO_EDGE)}}else if(W0.length>0){if(Y0&&N0){let F0=OJ(W0[0]);$.texStorage2D(J.TEXTURE_2D,I0,s,F0.width,F0.height)}for(let F0=0,w0=W0.length;F0<w0;F0++)if(u=W0[F0],Y0){if(_0)$.texSubImage2D(J.TEXTURE_2D,F0,0,0,H0,C,u)}else $.texImage2D(J.TEXTURE_2D,F0,s,H0,C,u);R.generateMipmaps=!1}else if(Y0){if(N0){let F0=OJ(c);$.texStorage2D(J.TEXTURE_2D,I0,s,F0.width,F0.height)}if(_0)$.texSubImage2D(J.TEXTURE_2D,0,0,0,H0,C,c)}else $.texImage2D(J.TEXTURE_2D,0,s,H0,C,c);if(A(R)&&R.mipmapsAutoUpdate===!0)z(e);if(X0.__version=K0.version,R.onUpdate)R.onUpdate(R)}V.__version=R.version}function zJ(V,R,v){if(R.image.length!==6)return;let e=l0(V,R),r=R.source;$.bindTexture(J.TEXTURE_CUBE_MAP,V.__webglTexture,J.TEXTURE0+v);let K0=W.get(r);if(r.version!==K0.__version||e===!0){$.activeTexture(J.TEXTURE0+v);let X0=n0.getPrimaries(n0.workingColorSpace),m=R.colorSpace===p9?null:n0.getPrimaries(R.colorSpace),c=R.colorSpace===p9||X0===m?J.NONE:J.BROWSER_DEFAULT_WEBGL;$.pixelStorei(J.UNPACK_FLIP_Y_WEBGL,R.flipY),$.pixelStorei(J.UNPACK_PREMULTIPLY_ALPHA_WEBGL,R.premultiplyAlpha),$.pixelStorei(J.UNPACK_ALIGNMENT,R.unpackAlignment),$.pixelStorei(J.UNPACK_COLORSPACE_CONVERSION_WEBGL,c);let H0=R.isCompressedTexture||R.image[0].isCompressedTexture,C=R.image[0]&&R.image[0].isDataTexture,s=[];for(let D0=0;D0<6;D0++){if(!H0&&!C)s[D0]=I(R.image[D0],!0,Z.maxCubemapSize);else s[D0]=C?R.image[D0].image:R.image[D0];s[D0]=y0(R,s[D0])}let u=s[0],W0=K.convert(R.format,R.colorSpace),Y0=K.convert(R.type),N0=T(R.internalFormat,W0,Y0,R.normalized,R.colorSpace),_0=R.isVideoTexture!==!0,I0=K0.__version===void 0||e===!0,F0=r.dataReady,w0=L(R,u);$J(J.TEXTURE_CUBE_MAP,R);let p0;if(R.isDepthTexture){if(N0=O(R.format===P9,R.type),I0)if(_0)$.texStorage2D(J.TEXTURE_CUBE_MAP,1,N0,u.width,u.height);else for(let D0=0;D0<6;D0++)$.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,N0,u.width,u.height,0,W0,Y0,null)}else if(H0){if(_0&&I0)$.texStorage2D(J.TEXTURE_CUBE_MAP,w0,N0,u.width,u.height);for(let D0=0;D0<6;D0++){p0=s[D0].mipmaps;for(let WJ=0;WJ<p0.length;WJ++){let kJ=p0[WJ];if(R.format!==E9)if(W0!==null)if(_0){if(F0)$.compressedTexSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,WJ,0,0,kJ.width,kJ.height,W0,kJ.data)}else $.compressedTexImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,WJ,N0,kJ.width,kJ.height,0,kJ.data);else S0("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()");else if(_0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,WJ,0,0,kJ.width,kJ.height,W0,Y0,kJ.data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,WJ,N0,kJ.width,kJ.height,0,W0,Y0,kJ.data)}}}else{if(p0=R.mipmaps,_0&&I0){if(p0.length>0)w0++;let D0=OJ(s[0]);$.texStorage2D(J.TEXTURE_CUBE_MAP,w0,N0,D0.width,D0.height)}for(let D0=0;D0<6;D0++)if(C){if(_0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,0,0,s[D0].width,s[D0].height,W0,Y0,s[D0].data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,N0,s[D0].width,s[D0].height,0,W0,Y0,s[D0].data);for(let WJ=0;WJ<p0.length;WJ++){let W9=p0[WJ].image[D0].image;if(_0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,WJ+1,0,0,W9.width,W9.height,W0,Y0,W9.data)}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,WJ+1,N0,W9.width,W9.height,0,W0,Y0,W9.data)}}else{if(_0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,0,0,W0,Y0,s[D0])}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,0,N0,W0,Y0,s[D0]);for(let WJ=0;WJ<p0.length;WJ++){let kJ=p0[WJ];if(_0){if(F0)$.texSubImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,WJ+1,0,0,W0,Y0,kJ.image[D0])}else $.texImage2D(J.TEXTURE_CUBE_MAP_POSITIVE_X+D0,WJ+1,N0,W0,Y0,kJ.image[D0])}}}if(A(R)&&R.mipmapsAutoUpdate===!0)z(J.TEXTURE_CUBE_MAP);if(K0.__version=r.version,R.onUpdate)R.onUpdate(R)}V.__version=R.version}function J0(V,R,v,e,r,K0){let X0=K.convert(v.format,v.colorSpace),m=K.convert(v.type),c=T(v.internalFormat,X0,m,v.normalized,v.colorSpace),H0=W.get(R),C=W.get(v);if(C.__renderTarget=R,!H0.__hasExternalTextures){let s=Math.max(1,R.width>>K0),u=Math.max(1,R.height>>K0);if(r===J.TEXTURE_3D||r===J.TEXTURE_2D_ARRAY)$.texImage3D(r,K0,c,s,u,R.depth,0,X0,m,null);else $.texImage2D(r,K0,c,s,u,0,X0,m,null)}if($.bindFramebuffer(J.FRAMEBUFFER,V),t0(R))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,e,r,C.__webglTexture,0,E0(R));else if(r===J.TEXTURE_2D||r>=J.TEXTURE_CUBE_MAP_POSITIVE_X&&r<=J.TEXTURE_CUBE_MAP_NEGATIVE_Z)J.framebufferTexture2D(J.FRAMEBUFFER,e,r,C.__webglTexture,K0);$.bindFramebuffer(J.FRAMEBUFFER,null)}function C0(V,R,v){if(J.bindRenderbuffer(J.RENDERBUFFER,V),R.depthBuffer){let e=R.depthTexture,r=e&&e.isDepthTexture?e.type:null,K0=O(R.stencilBuffer,r),X0=R.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;if(t0(R))Y.renderbufferStorageMultisampleEXT(J.RENDERBUFFER,E0(R),K0,R.width,R.height);else if(v)J.renderbufferStorageMultisample(J.RENDERBUFFER,E0(R),K0,R.width,R.height);else J.renderbufferStorage(J.RENDERBUFFER,K0,R.width,R.height);J.framebufferRenderbuffer(J.FRAMEBUFFER,X0,J.RENDERBUFFER,V)}else{let e=R.textures;for(let r=0;r<e.length;r++){let K0=e[r],X0=K.convert(K0.format,K0.colorSpace),m=K.convert(K0.type),c=T(K0.internalFormat,X0,m,K0.normalized,K0.colorSpace);if(t0(R))Y.renderbufferStorageMultisampleEXT(J.RENDERBUFFER,E0(R),c,R.width,R.height);else if(v)J.renderbufferStorageMultisample(J.RENDERBUFFER,E0(R),c,R.width,R.height);else J.renderbufferStorage(J.RENDERBUFFER,c,R.width,R.height)}}J.bindRenderbuffer(J.RENDERBUFFER,null)}function j0(V,R,v){let e=R.isWebGLCubeRenderTarget===!0;if($.bindFramebuffer(J.FRAMEBUFFER,V),!(R.depthTexture&&R.depthTexture.isDepthTexture))throw Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let r=W.get(R.depthTexture);r.__renderTarget=R;let K0=e?R.depthTexture.image[0]:R.depthTexture.image;if(!r.__webglTexture||K0.width!==R.width||K0.height!==R.height)K0.width=R.width,K0.height=R.height,R.depthTexture.needsUpdate=!0;if(e)R0(R.depthTexture,0);else k0(R.depthTexture,0);let X0=r.__webglTexture,m=E0(R),c=e?J.TEXTURE_CUBE_MAP_POSITIVE_X+v:J.TEXTURE_2D,H0=R.depthTexture.format===P9?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;if(R.depthTexture.format===F8)if(t0(R))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,H0,c,X0,0,m);else J.framebufferTexture2D(J.FRAMEBUFFER,H0,c,X0,0);else if(R.depthTexture.format===P9)if(t0(R))Y.framebufferTexture2DMultisampleEXT(J.FRAMEBUFFER,H0,c,X0,0,m);else J.framebufferTexture2D(J.FRAMEBUFFER,H0,c,X0,0);else throw Error("THREE.WebGLTextures: Unknown depthTexture format.")}function h0(V){let R=W.get(V),v=V.isWebGLCubeRenderTarget===!0;if(R.__boundDepthTexture!==V.depthTexture){let e=V.depthTexture;if(R.__depthDisposeCallback)R.__depthDisposeCallback();if(e){let r=()=>{delete R.__boundDepthTexture,delete R.__depthDisposeCallback,e.removeEventListener("dispose",r)};e.addEventListener("dispose",r),R.__depthDisposeCallback=r}R.__boundDepthTexture=e}if(V.depthTexture&&!R.__autoAllocateDepthBuffer)if(v)for(let e=0;e<6;e++)j0(R.__webglFramebuffer[e],V,e);else if(V.texture.mipmaps.length>0)j0(R.__webglFramebuffer[0],V,0);else j0(R.__webglFramebuffer,V,0);else if(v){R.__webglDepthbuffer=[];for(let e=0;e<6;e++)if($.bindFramebuffer(J.FRAMEBUFFER,R.__webglFramebuffer[e]),R.__webglDepthbuffer[e]===void 0)R.__webglDepthbuffer[e]=J.createRenderbuffer(),C0(R.__webglDepthbuffer[e],V,!1);else{let r=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,K0=R.__webglDepthbuffer[e];J.bindRenderbuffer(J.RENDERBUFFER,K0),J.framebufferRenderbuffer(J.FRAMEBUFFER,r,J.RENDERBUFFER,K0)}}else{if(V.texture.mipmaps.length>0)$.bindFramebuffer(J.FRAMEBUFFER,R.__webglFramebuffer[0]);else $.bindFramebuffer(J.FRAMEBUFFER,R.__webglFramebuffer);if(R.__webglDepthbuffer===void 0)R.__webglDepthbuffer=J.createRenderbuffer(),C0(R.__webglDepthbuffer,V,!1);else{let r=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,K0=R.__webglDepthbuffer;J.bindRenderbuffer(J.RENDERBUFFER,K0),J.framebufferRenderbuffer(J.FRAMEBUFFER,r,J.RENDERBUFFER,K0)}}$.bindFramebuffer(J.FRAMEBUFFER,null)}function i0(V,R,v){let e=W.get(V);if(R!==void 0)J0(e.__webglFramebuffer,V,V.texture,J.COLOR_ATTACHMENT0,J.TEXTURE_2D,0);if(v!==void 0)h0(V)}function S(V){let R=V.texture,v=W.get(V),e=W.get(R);V.addEventListener("dispose",p),y(V);let r=V.textures,K0=V.isWebGLCubeRenderTarget===!0,X0=r.length>1;if(!X0){if(e.__webglTexture===void 0)e.__webglTexture=J.createTexture();e.__version=R.version,H.memory.textures++}if(K0){v.__webglFramebuffer=[];for(let m=0;m<6;m++)if(R.mipmaps.length>0){v.__webglFramebuffer[m]=[];for(let c=0;c<R.mipmaps.length;c++)v.__webglFramebuffer[m][c]=J.createFramebuffer()}else v.__webglFramebuffer[m]=J.createFramebuffer()}else{if(R.mipmaps.length>0){v.__webglFramebuffer=[];for(let m=0;m<R.mipmaps.length;m++)v.__webglFramebuffer[m]=J.createFramebuffer()}else v.__webglFramebuffer=J.createFramebuffer();if(X0)for(let m=0,c=r.length;m<c;m++){let H0=W.get(r[m]);if(H0.__webglTexture===void 0)H0.__webglTexture=J.createTexture(),H.memory.textures++}if(V.samples>0&&t0(V)===!1){v.__webglMultisampledFramebuffer=J.createFramebuffer(),v.__webglColorRenderbuffer=[],$.bindFramebuffer(J.FRAMEBUFFER,v.__webglMultisampledFramebuffer);for(let m=0;m<r.length;m++){let c=r[m];v.__webglColorRenderbuffer[m]=J.createRenderbuffer(),J.bindRenderbuffer(J.RENDERBUFFER,v.__webglColorRenderbuffer[m]);let H0=K.convert(c.format,c.colorSpace),C=K.convert(c.type),s=T(c.internalFormat,H0,C,c.normalized,c.colorSpace,V.isXRRenderTarget===!0),u=E0(V);J.renderbufferStorageMultisample(J.RENDERBUFFER,u,s,V.width,V.height),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+m,J.RENDERBUFFER,v.__webglColorRenderbuffer[m])}if(J.bindRenderbuffer(J.RENDERBUFFER,null),V.depthBuffer)v.__webglDepthRenderbuffer=J.createRenderbuffer(),C0(v.__webglDepthRenderbuffer,V,!0);$.bindFramebuffer(J.FRAMEBUFFER,null)}}if(K0){$.bindTexture(J.TEXTURE_CUBE_MAP,e.__webglTexture),$J(J.TEXTURE_CUBE_MAP,R);for(let m=0;m<6;m++)if(R.mipmaps.length>0)for(let c=0;c<R.mipmaps.length;c++)J0(v.__webglFramebuffer[m][c],V,R,J.COLOR_ATTACHMENT0,J.TEXTURE_CUBE_MAP_POSITIVE_X+m,c);else J0(v.__webglFramebuffer[m],V,R,J.COLOR_ATTACHMENT0,J.TEXTURE_CUBE_MAP_POSITIVE_X+m,0);if(A(R))z(J.TEXTURE_CUBE_MAP);else if(R.mipmaps.length>0)J.texParameteri(J.TEXTURE_CUBE_MAP,J.TEXTURE_MAX_LEVEL,R.mipmaps.length-1);$.unbindTexture()}else if(X0){for(let m=0,c=r.length;m<c;m++){let H0=r[m],C=W.get(H0),s=J.TEXTURE_2D;if(V.isWebGL3DRenderTarget||V.isWebGLArrayRenderTarget)s=V.isWebGL3DRenderTarget?J.TEXTURE_3D:J.TEXTURE_2D_ARRAY;if($.bindTexture(s,C.__webglTexture),$J(s,H0),J0(v.__webglFramebuffer,V,H0,J.COLOR_ATTACHMENT0+m,s,0),A(H0))z(s)}$.unbindTexture()}else{let m=J.TEXTURE_2D;if(V.isWebGL3DRenderTarget||V.isWebGLArrayRenderTarget)m=V.isWebGL3DRenderTarget?J.TEXTURE_3D:J.TEXTURE_2D_ARRAY;if($.bindTexture(m,e.__webglTexture),$J(m,R),R.mipmaps.length>0)for(let c=0;c<R.mipmaps.length;c++)J0(v.__webglFramebuffer[c],V,R,J.COLOR_ATTACHMENT0,m,c);else J0(v.__webglFramebuffer,V,R,J.COLOR_ATTACHMENT0,m,0);if(A(R))z(m);else if(R.mipmaps.length>0)J.texParameteri(m,J.TEXTURE_MAX_LEVEL,R.mipmaps.length-1);$.unbindTexture()}if(V.depthBuffer)h0(V)}function SJ(V){let R=V.textures;for(let v=0,e=R.length;v<e;v++){let r=R[v];if(A(r)&&r.mipmapsAutoUpdate===!0){let K0=_(V),X0=W.get(r).__webglTexture;$.bindTexture(K0,X0),z(K0),$.unbindTexture()}}}let r0=[];function qJ(V){if(V.samples>0){if(t0(V)===!1){let{textures:R,width:v,height:e}=V,r=J.COLOR_BUFFER_BIT,K0=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT,X0=W.get(V),m=R.length>1;if(m)for(let H0=0;H0<R.length;H0++)$.bindFramebuffer(J.FRAMEBUFFER,X0.__webglMultisampledFramebuffer),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+H0,J.RENDERBUFFER,null),$.bindFramebuffer(J.FRAMEBUFFER,X0.__webglFramebuffer),J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0+H0,J.TEXTURE_2D,null,0);if($.bindFramebuffer(J.READ_FRAMEBUFFER,X0.__webglMultisampledFramebuffer),V.texture.mipmaps.length>0)$.bindFramebuffer(J.DRAW_FRAMEBUFFER,X0.__webglFramebuffer[0]);else $.bindFramebuffer(J.DRAW_FRAMEBUFFER,X0.__webglFramebuffer);for(let H0=0;H0<R.length;H0++){if(V.resolveDepthBuffer){if(V.depthBuffer)r|=J.DEPTH_BUFFER_BIT;if(V.stencilBuffer&&V.resolveStencilBuffer)r|=J.STENCIL_BUFFER_BIT}if(m){J.framebufferRenderbuffer(J.READ_FRAMEBUFFER,J.COLOR_ATTACHMENT0,J.RENDERBUFFER,X0.__webglColorRenderbuffer[H0]);let C=W.get(R[H0]).__webglTexture;J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0,J.TEXTURE_2D,C,0)}if(J.blitFramebuffer(0,0,v,e,0,0,v,e,r,J.NEAREST),X===!0){if(r0.length=0,r0.push(J.COLOR_ATTACHMENT0+H0),V.depthBuffer&&V.storeMultisampledDepthBuffer===!1)r0.push(K0);J.invalidateFramebuffer(J.READ_FRAMEBUFFER,r0)}}if($.bindFramebuffer(J.READ_FRAMEBUFFER,null),$.bindFramebuffer(J.DRAW_FRAMEBUFFER,null),m)for(let H0=0;H0<R.length;H0++){$.bindFramebuffer(J.FRAMEBUFFER,X0.__webglMultisampledFramebuffer),J.framebufferRenderbuffer(J.FRAMEBUFFER,J.COLOR_ATTACHMENT0+H0,J.RENDERBUFFER,X0.__webglColorRenderbuffer[H0]);let C=W.get(R[H0]).__webglTexture;$.bindFramebuffer(J.FRAMEBUFFER,X0.__webglFramebuffer),J.framebufferTexture2D(J.DRAW_FRAMEBUFFER,J.COLOR_ATTACHMENT0+H0,J.TEXTURE_2D,C,0)}$.bindFramebuffer(J.DRAW_FRAMEBUFFER,X0.__webglMultisampledFramebuffer)}else if(V.depthBuffer&&V.storeMultisampledDepthBuffer===!1&&X){let R=V.stencilBuffer?J.DEPTH_STENCIL_ATTACHMENT:J.DEPTH_ATTACHMENT;J.invalidateFramebuffer(J.DRAW_FRAMEBUFFER,[R])}}}function E0(V){return Math.min(Z.maxSamples,V.samples)}function t0(V){let R=W.get(V);return V.samples>0&&Q.has("WEBGL_multisampled_render_to_texture")===!0&&R.__useRenderToTexture!==!1}function T0(V){let R=H.render.frame;if(q.get(V)!==R)q.set(V,R),V.update()}function y0(V,R){let{colorSpace:v,format:e,type:r}=V;if(V.isCompressedTexture===!0||V.isVideoTexture===!0)return R;if(v!==FQ&&v!==p9)if(n0.getTransfer(v)===HJ){if(e!==E9||r!==oJ)S0("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.")}else v0("WebGLTextures: Unsupported texture color space:",v);return R}function OJ(V){if(typeof HTMLImageElement<"u"&&V instanceof HTMLImageElement)U.width=V.naturalWidth||V.width,U.height=V.naturalHeight||V.height;else if(typeof VideoFrame<"u"&&V instanceof VideoFrame)U.width=V.displayWidth,U.height=V.displayHeight;else U.width=V.width,U.height=V.height;return U}this.allocateTextureUnit=i,this.resetTextureUnits=a,this.getTextureUnits=Q0,this.setTextureUnits=M0,this.setTexture2D=k0,this.setTexture2DArray=A0,this.setTexture3D=P0,this.setTextureCube=R0,this.rebindTextures=i0,this.setupRenderTarget=S,this.updateRenderTargetMipmap=SJ,this.updateMultisampleRenderTarget=qJ,this.setupDepthRenderbuffer=h0,this.setupFrameBufferTexture=J0,this.useMultisampledRTT=t0,this.dispose=n}function ZG(J,Q){function $(W,Z=p9){let K,H=n0.getTransfer(Z);if(W===oJ)return J.UNSIGNED_BYTE;if(W===j6)return J.UNSIGNED_SHORT_4_4_4_4;if(W===y6)return J.UNSIGNED_SHORT_5_5_5_1;if(W===VW)return J.UNSIGNED_INT_5_9_9_9_REV;if(W===BW)return J.UNSIGNED_INT_10F_11F_11F_REV;if(W===kW)return J.BYTE;if(W===LW)return J.SHORT;if(W===T8)return J.UNSIGNED_SHORT;if(W===S6)return J.INT;if(W===_9)return J.UNSIGNED_INT;if(W===N9)return J.FLOAT;if(W===J9)return J.HALF_FLOAT;if(W===zW)return J.ALPHA;if(W===IW)return J.RGB;if(W===E9)return J.RGBA;if(W===F8)return J.DEPTH_COMPONENT;if(W===P9)return J.DEPTH_STENCIL;if(W===AW)return J.RED;if(W===v6)return J.RED_INTEGER;if(W===g9)return J.RG;if(W===f6)return J.RG_INTEGER;if(W===h6)return J.RGBA_INTEGER;if(W===B7||W===z7||W===I7||W===A7)if(H===HJ)if(K=Q.get("WEBGL_compressed_texture_s3tc_srgb"),K!==null){if(W===B7)return K.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(W===z7)return K.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(W===I7)return K.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(W===A7)return K.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(K=Q.get("WEBGL_compressed_texture_s3tc"),K!==null){if(W===B7)return K.COMPRESSED_RGB_S3TC_DXT1_EXT;if(W===z7)return K.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(W===I7)return K.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(W===A7)return K.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(W===b6||W===x6||W===g6||W===p6)if(K=Q.get("WEBGL_compressed_texture_pvrtc"),K!==null){if(W===b6)return K.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(W===x6)return K.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(W===g6)return K.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(W===p6)return K.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(W===m6||W===l6||W===d6||W===u6||W===c6||W===_7||W===n6)if(K=Q.get("WEBGL_compressed_texture_etc"),K!==null){if(W===m6||W===l6)return H===HJ?K.COMPRESSED_SRGB8_ETC2:K.COMPRESSED_RGB8_ETC2;if(W===d6)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:K.COMPRESSED_RGBA8_ETC2_EAC;if(W===u6)return K.COMPRESSED_R11_EAC;if(W===c6)return K.COMPRESSED_SIGNED_R11_EAC;if(W===_7)return K.COMPRESSED_RG11_EAC;if(W===n6)return K.COMPRESSED_SIGNED_RG11_EAC}else return null;if(W===s6||W===i6||W===o6||W===a6||W===r6||W===t6||W===e6||W===JQ||W===QQ||W===$Q||W===WQ||W===ZQ||W===KQ||W===HQ)if(K=Q.get("WEBGL_compressed_texture_astc"),K!==null){if(W===s6)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:K.COMPRESSED_RGBA_ASTC_4x4_KHR;if(W===i6)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:K.COMPRESSED_RGBA_ASTC_5x4_KHR;if(W===o6)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:K.COMPRESSED_RGBA_ASTC_5x5_KHR;if(W===a6)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:K.COMPRESSED_RGBA_ASTC_6x5_KHR;if(W===r6)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:K.COMPRESSED_RGBA_ASTC_6x6_KHR;if(W===t6)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:K.COMPRESSED_RGBA_ASTC_8x5_KHR;if(W===e6)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:K.COMPRESSED_RGBA_ASTC_8x6_KHR;if(W===JQ)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:K.COMPRESSED_RGBA_ASTC_8x8_KHR;if(W===QQ)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:K.COMPRESSED_RGBA_ASTC_10x5_KHR;if(W===$Q)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:K.COMPRESSED_RGBA_ASTC_10x6_KHR;if(W===WQ)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:K.COMPRESSED_RGBA_ASTC_10x8_KHR;if(W===ZQ)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:K.COMPRESSED_RGBA_ASTC_10x10_KHR;if(W===KQ)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:K.COMPRESSED_RGBA_ASTC_12x10_KHR;if(W===HQ)return H===HJ?K.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:K.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(W===YQ||W===XQ||W===UQ)if(K=Q.get("EXT_texture_compression_bptc"),K!==null){if(W===YQ)return H===HJ?K.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:K.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(W===XQ)return K.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(W===UQ)return K.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(W===GQ||W===NQ||W===P7||W===EQ)if(K=Q.get("EXT_texture_compression_rgtc"),K!==null){if(W===GQ)return K.COMPRESSED_RED_RGTC1_EXT;if(W===NQ)return K.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(W===P7)return K.COMPRESSED_RED_GREEN_RGTC2_EXT;if(W===EQ)return K.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;if(W===x9)return J.UNSIGNED_INT_24_8;return J[W]!==void 0?J[W]:null}return{convert:$}}var KG=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,HG=`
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

}`;class _Z{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(J,Q){if(this.texture===null){let $=new b7(J.texture);if(J.depthNear!==Q.depthNear||J.depthFar!==Q.depthFar)this.depthNear=J.depthNear,this.depthFar=J.depthFar;this.texture=$}}getMesh(J){if(this.texture!==null){if(this.mesh===null){let Q=J.cameras[0].viewport,$=new O9({vertexShader:KG,fragmentShader:HG,uniforms:{depthColor:{value:this.texture},depthWidth:{value:Q.z},depthHeight:{value:Q.w}}});this.mesh=new D9(new b8(20,20),$)}}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class PZ extends q9{constructor(J,Q){super();let $=this,W=null,Z=1,K=null,H="local-floor",Y=1,X=null,U=null,q=null,N=null,G=null,D=null,k=typeof XRWebGLBinding<"u",B=new _Z,E={},F=Q.getContextAttributes(),I=null,A=null,z=[],_=[],T=new JJ,O=null,L=null,y=new yJ;y.viewport=new EJ;let l=new yJ;l.viewport=new EJ;let j=[y,l],p=new uQ,t=null,P=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(i){let $0=z[i];if($0===void 0)$0=new y8,z[i]=$0;return $0.getTargetRaySpace()},this.getControllerGrip=function(i){let $0=z[i];if($0===void 0)$0=new y8,z[i]=$0;return $0.getGripSpace()},this.getHand=function(i){let $0=z[i];if($0===void 0)$0=new y8,z[i]=$0;return $0.getHandSpace()};function n(i){let $0=_.indexOf(i.inputSource);if($0===-1)return;let k0=z[$0];if(k0!==void 0)k0.update(i.inputSource,i.frame,X||K),k0.dispatchEvent({type:i.type,data:i.inputSource})}function o(){W.removeEventListener("select",n),W.removeEventListener("selectstart",n),W.removeEventListener("selectend",n),W.removeEventListener("squeeze",n),W.removeEventListener("squeezestart",n),W.removeEventListener("squeezeend",n),W.removeEventListener("end",o),W.removeEventListener("inputsourceschange",h);for(let i=0;i<z.length;i++){let $0=_[i];if($0===null)continue;_[i]=null,z[i].disconnect($0)}t=null,P=null,B.reset();for(let i in E)delete E[i];if(J.setRenderTarget(I),G=null,N=null,q=null,W=null,A=null,M0.stop(),$.isPresenting=!1,J.setPixelRatio(O),J.setSize(T.width,T.height,!1),L!==null){let i=L.camera;i.fov=L.fov,i.zoom=L.zoom,i.updateProjectionMatrix(),L=null}$.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(i){if(Z=i,$.isPresenting===!0)S0("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(i){if(H=i,$.isPresenting===!0)S0("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return X||K},this.setReferenceSpace=function(i){X=i},this.getBaseLayer=function(){return N!==null?N:G},this.getBinding=function(){if(q===null&&k)q=new XRWebGLBinding(W,Q);return q},this.getFrame=function(){return D},this.getSession=function(){return W},this.setSession=async function(i){if(W=i,W!==null){if(I=J.getRenderTarget(),W.addEventListener("select",n),W.addEventListener("selectstart",n),W.addEventListener("selectend",n),W.addEventListener("squeeze",n),W.addEventListener("squeezestart",n),W.addEventListener("squeezeend",n),W.addEventListener("end",o),W.addEventListener("inputsourceschange",h),F.xrCompatible!==!0)await Q.makeXRCompatible();if(O=J.getPixelRatio(),J.getSize(T),!(k&&("createProjectionLayer"in XRWebGLBinding.prototype))){let k0={antialias:F.antialias,alpha:!0,depth:F.depth,stencil:F.stencil,framebufferScaleFactor:Z};G=new XRWebGLLayer(W,Q,k0),W.updateRenderState({baseLayer:G}),J.setPixelRatio(1),J.setSize(G.framebufferWidth,G.framebufferHeight,!1),A=new dJ(G.framebufferWidth,G.framebufferHeight,{format:E9,type:oJ,colorSpace:J.outputColorSpace,stencilBuffer:F.stencil,resolveDepthBuffer:G.ignoreDepthValues===!1,resolveStencilBuffer:G.ignoreDepthValues===!1,storeMultisampledDepthBuffer:G.ignoreDepthValues===!1,storeMultisampledStencilBuffer:G.ignoreDepthValues===!1})}else{let k0=null,A0=null,P0=null;if(F.depth)P0=F.stencil?Q.DEPTH24_STENCIL8:Q.DEPTH_COMPONENT24,k0=F.stencil?P9:F8,A0=F.stencil?x9:_9;let R0={colorFormat:Q.RGBA8,depthFormat:P0,scaleFactor:Z};q=this.getBinding(),N=q.createProjectionLayer(R0),W.updateRenderState({layers:[N]}),J.setPixelRatio(1),J.setSize(N.textureWidth,N.textureHeight,!1),A=new dJ(N.textureWidth,N.textureHeight,{format:E9,type:oJ,depthTexture:new w9(N.textureWidth,N.textureHeight,A0,void 0,void 0,void 0,void 0,void 0,void 0,k0),stencilBuffer:F.stencil,colorSpace:J.outputColorSpace,samples:F.antialias?4:0,resolveDepthBuffer:N.ignoreDepthValues===!1,resolveStencilBuffer:N.ignoreDepthValues===!1,storeMultisampledDepthBuffer:N.ignoreDepthValues===!1,storeMultisampledStencilBuffer:N.ignoreDepthValues===!1})}A.isXRRenderTarget=!0,this.setFoveation(Y),X=null,K=await W.requestReferenceSpace(H),M0.setContext(W),M0.start(),$.isPresenting=!0,$.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(W!==null)return W.environmentBlendMode},this.getDepthTexture=function(){return B.getDepthTexture()};function h(i){for(let $0=0;$0<i.removed.length;$0++){let k0=i.removed[$0],A0=_.indexOf(k0);if(A0>=0)_[A0]=null,z[A0].disconnect(k0)}for(let $0=0;$0<i.added.length;$0++){let k0=i.added[$0],A0=_.indexOf(k0);if(A0===-1){for(let R0=0;R0<z.length;R0++)if(R0>=_.length){_.push(k0),A0=R0;break}else if(_[R0]===null){_[R0]=k0,A0=R0;break}if(A0===-1)break}let P0=z[A0];if(P0)P0.connect(k0)}}function Z0(i,$0){if($0===null)i.matrixWorld.copy(i.matrix);else i.matrixWorld.multiplyMatrices($0.matrixWorld,i.matrix);i.matrixWorldInverse.copy(i.matrixWorld).invert()}this.updateCamera=function(i){if(W===null)return;let{near:$0,far:k0}=i;if(B.texture!==null){if(B.depthNear>0)$0=B.depthNear;if(B.depthFar>0)k0=B.depthFar}if(p.near=l.near=y.near=$0,p.far=l.far=y.far=k0,t!==p.near||P!==p.far)W.updateRenderState({depthNear:p.near,depthFar:p.far}),t=p.near,P=p.far;p.layers.mask=i.layers.mask|6,y.layers.mask=p.layers.mask&-5,l.layers.mask=p.layers.mask&-3;let A0=i.parent,P0=p.cameras;Z0(p,A0);for(let R0=0;R0<P0.length;R0++)Z0(P0[R0],A0);if(p.projectionMatrix.copy(y.projectionMatrix),p.projectionMatrixInverse.copy(y.projectionMatrixInverse),L===null&&i.isPerspectiveCamera)L={camera:i,fov:i.fov,zoom:i.zoom};d(i,p,A0)};function d(i,$0,k0){if(k0===null)i.matrix.copy($0.matrixWorld);else i.matrix.copy(k0.matrixWorld),i.matrix.invert(),i.matrix.multiply($0.matrixWorld);if(i.matrix.decompose(i.position,i.quaternion,i.scale),i.updateMatrixWorld(!0),i.projectionMatrix.copy($0.projectionMatrix),i.projectionMatrixInverse.copy($0.projectionMatrixInverse),i.isPerspectiveCamera)i.fov=D7*2*Math.atan(1/i.projectionMatrix.elements[5]),i.zoom=1}this.getCamera=function(){return p},this.getFoveation=function(){if(N===null&&G===null)return;return Y},this.setFoveation=function(i){if(Y=i,N!==null)N.fixedFoveation=i;if(G!==null&&G.fixedFoveation!==void 0)G.fixedFoveation=i},this.hasDepthSensing=function(){return B.texture!==null},this.getDepthSensingMesh=function(){return B.getMesh(p)},this.getCameraTexture=function(i){return E[i]};let a=null;function Q0(i,$0){if(U=$0.getViewerPose(X||K),D=$0,U!==null){let k0=U.views;if(G!==null)J.setRenderTargetFramebuffer(A,G.framebuffer),J.setRenderTarget(A);let A0=!1;if(k0.length!==p.cameras.length)p.cameras.length=0,A0=!0;for(let g0=0;g0<k0.length;g0++){let f0=k0[g0],$J=null;if(G!==null)$J=G.getViewport(f0);else{let XJ=q.getViewSubImage(N,f0);if($J=XJ.viewport,g0===0)J.setRenderTargetTextures(A,XJ.colorTexture,XJ.depthStencilTexture),J.setRenderTarget(A)}let l0=j[g0];if(l0===void 0)l0=new yJ,l0.layers.enable(g0),l0.viewport=new EJ,j[g0]=l0;if(l0.matrix.fromArray(f0.transform.matrix),l0.matrix.decompose(l0.position,l0.quaternion,l0.scale),l0.projectionMatrix.fromArray(f0.projectionMatrix),l0.projectionMatrixInverse.copy(l0.projectionMatrix).invert(),l0.viewport.set($J.x,$J.y,$J.width,$J.height),g0===0)p.matrix.copy(l0.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale);if(A0===!0)p.cameras.push(l0)}let P0=W.enabledFeatures;if(P0&&P0.includes("depth-sensing")&&W.depthUsage=="gpu-optimized"&&k){q=$.getBinding();let g0=q.getDepthInformation(k0[0]);if(g0&&g0.isValid&&g0.texture)B.init(g0,W.renderState)}if(P0&&P0.includes("camera-access")&&k){J.state.unbindTexture(),q=$.getBinding();for(let g0=0;g0<k0.length;g0++){let f0=k0[g0].camera;if(f0){let $J=E[f0];if(!$J)$J=new b7,E[f0]=$J;let l0=q.getCameraImage(f0);$J.sourceTexture=l0}}}}for(let k0=0;k0<z.length;k0++){let A0=_[k0],P0=z[k0];if(A0!==null&&P0!==void 0)P0.update(A0,$0,X||K)}if(a)a(i,$0);if($0.detectedPlanes)$.dispatchEvent({type:"planesdetected",data:$0});D=null}let M0=new NZ;M0.setAnimationLoop(Q0),this.setAnimationLoop=function(i){a=i},this.dispose=function(){}}}var YG=new UJ,CZ=new b0;CZ.set(-1,0,0,0,1,0,0,0,1);function XG(J,Q){function $(E,F){if(E.matrixAutoUpdate===!0)E.updateMatrix();F.value.copy(E.matrix)}function W(E,F){if(F.color.getRGB(E.fogColor.value,wQ(J)),F.isFog)E.fogNear.value=F.near,E.fogFar.value=F.far;else if(F.isFogExp2)E.fogDensity.value=F.density}function Z(E,F,I,A,z){if(F.isNodeMaterial)F.uniformsNeedUpdate=!1;else if(F.isMeshBasicMaterial)K(E,F);else if(F.isMeshLambertMaterial){if(K(E,F),F.envMap)E.envMapIntensity.value=F.envMapIntensity}else if(F.isMeshToonMaterial)K(E,F),N(E,F);else if(F.isMeshPhongMaterial){if(K(E,F),q(E,F),F.envMap)E.envMapIntensity.value=F.envMapIntensity}else if(F.isMeshStandardMaterial){if(K(E,F),G(E,F),F.isMeshPhysicalMaterial)D(E,F,z)}else if(F.isMeshMatcapMaterial)K(E,F),k(E,F);else if(F.isMeshDepthMaterial)K(E,F);else if(F.isMeshDistanceMaterial)K(E,F),B(E,F);else if(F.isMeshNormalMaterial)K(E,F);else if(F.isLineBasicMaterial){if(H(E,F),F.isLineDashedMaterial)Y(E,F)}else if(F.isPointsMaterial)X(E,F,I,A);else if(F.isSpriteMaterial)U(E,F);else if(F.isShadowMaterial)E.color.value.copy(F.color),E.opacity.value=F.opacity;else if(F.isShaderMaterial)F.uniformsNeedUpdate=!1}function K(E,F){if(E.opacity.value=F.opacity,F.color)E.diffuse.value.copy(F.color);if(F.emissive)E.emissive.value.copy(F.emissive).multiplyScalar(F.emissiveIntensity);if(F.map)E.map.value=F.map,$(F.map,E.mapTransform);if(F.alphaMap)E.alphaMap.value=F.alphaMap,$(F.alphaMap,E.alphaMapTransform);if(F.bumpMap){if(E.bumpMap.value=F.bumpMap,$(F.bumpMap,E.bumpMapTransform),E.bumpScale.value=F.bumpScale,F.side===vJ)E.bumpScale.value*=-1}if(F.normalMap){if(E.normalMap.value=F.normalMap,$(F.normalMap,E.normalMapTransform),E.normalScale.value.copy(F.normalScale),F.side===vJ)E.normalScale.value.negate()}if(F.displacementMap)E.displacementMap.value=F.displacementMap,$(F.displacementMap,E.displacementMapTransform),E.displacementScale.value=F.displacementScale,E.displacementBias.value=F.displacementBias;if(F.emissiveMap)E.emissiveMap.value=F.emissiveMap,$(F.emissiveMap,E.emissiveMapTransform);if(F.specularMap)E.specularMap.value=F.specularMap,$(F.specularMap,E.specularMapTransform);if(F.alphaTest>0)E.alphaTest.value=F.alphaTest;let I=Q.get(F),A=I.envMap,z=I.envMapRotation;if(A){if(E.envMap.value=A,E.envMapRotation.value.setFromMatrix4(YG.makeRotationFromEuler(z)).transpose(),A.isCubeTexture&&A.isRenderTargetTexture===!1)E.envMapRotation.value.premultiply(CZ);E.reflectivity.value=F.reflectivity,E.ior.value=F.ior,E.refractionRatio.value=F.refractionRatio}if(F.lightMap)E.lightMap.value=F.lightMap,E.lightMapIntensity.value=F.lightMapIntensity,$(F.lightMap,E.lightMapTransform);if(F.aoMap)E.aoMap.value=F.aoMap,E.aoMapIntensity.value=F.aoMapIntensity,$(F.aoMap,E.aoMapTransform)}function H(E,F){if(E.diffuse.value.copy(F.color),E.opacity.value=F.opacity,F.map)E.map.value=F.map,$(F.map,E.mapTransform)}function Y(E,F){E.dashSize.value=F.dashSize,E.totalSize.value=F.dashSize+F.gapSize,E.scale.value=F.scale}function X(E,F,I,A){if(E.diffuse.value.copy(F.color),E.opacity.value=F.opacity,E.size.value=F.size*I,E.scale.value=A*0.5,F.map)E.map.value=F.map,$(F.map,E.uvTransform);if(F.alphaMap)E.alphaMap.value=F.alphaMap,$(F.alphaMap,E.alphaMapTransform);if(F.alphaTest>0)E.alphaTest.value=F.alphaTest}function U(E,F){if(E.diffuse.value.copy(F.color),E.opacity.value=F.opacity,E.rotation.value=F.rotation,F.map)E.map.value=F.map,$(F.map,E.mapTransform);if(F.alphaMap)E.alphaMap.value=F.alphaMap,$(F.alphaMap,E.alphaMapTransform);if(F.alphaTest>0)E.alphaTest.value=F.alphaTest}function q(E,F){E.specular.value.copy(F.specular),E.shininess.value=Math.max(F.shininess,0.0001)}function N(E,F){if(F.gradientMap)E.gradientMap.value=F.gradientMap}function G(E,F){if(E.metalness.value=F.metalness,F.metalnessMap)E.metalnessMap.value=F.metalnessMap,$(F.metalnessMap,E.metalnessMapTransform);if(E.roughness.value=F.roughness,F.roughnessMap)E.roughnessMap.value=F.roughnessMap,$(F.roughnessMap,E.roughnessMapTransform);if(F.envMap)E.envMapIntensity.value=F.envMapIntensity}function D(E,F,I){if(E.ior.value=F.ior,F.diffuseRoughness>0){if(E.diffuseRoughness.value=F.diffuseRoughness,F.diffuseRoughnessMap)E.diffuseRoughnessMap.value=F.diffuseRoughnessMap,$(F.diffuseRoughnessMap,E.diffuseRoughnessMapTransform)}if(F.sheen>0){if(E.sheenColor.value.copy(F.sheenColor).multiplyScalar(F.sheen),E.sheenRoughness.value=F.sheenRoughness,F.sheenColorMap)E.sheenColorMap.value=F.sheenColorMap,$(F.sheenColorMap,E.sheenColorMapTransform);if(F.sheenRoughnessMap)E.sheenRoughnessMap.value=F.sheenRoughnessMap,$(F.sheenRoughnessMap,E.sheenRoughnessMapTransform)}if(F.clearcoat>0){if(E.clearcoat.value=F.clearcoat,E.clearcoatRoughness.value=F.clearcoatRoughness,F.clearcoatMap)E.clearcoatMap.value=F.clearcoatMap,$(F.clearcoatMap,E.clearcoatMapTransform);if(F.clearcoatRoughnessMap)E.clearcoatRoughnessMap.value=F.clearcoatRoughnessMap,$(F.clearcoatRoughnessMap,E.clearcoatRoughnessMapTransform);if(F.clearcoatNormalMap){if(E.clearcoatNormalMap.value=F.clearcoatNormalMap,$(F.clearcoatNormalMap,E.clearcoatNormalMapTransform),E.clearcoatNormalScale.value.copy(F.clearcoatNormalScale),F.side===vJ)E.clearcoatNormalScale.value.negate()}}if(F.dispersion>0)E.dispersion.value=F.dispersion;if(F.retroreflectivity>0)E.retroreflectivity.value=F.retroreflectivity;if(F.iridescence>0){if(E.iridescence.value=F.iridescence,E.iridescenceIOR.value=F.iridescenceIOR,E.iridescenceThicknessMinimum.value=F.iridescenceThicknessMinimum,E.iridescenceThicknessMaximum.value=F.iridescenceThicknessMaximum,F.iridescenceMap)E.iridescenceMap.value=F.iridescenceMap,$(F.iridescenceMap,E.iridescenceMapTransform);if(F.iridescenceThicknessMap)E.iridescenceThicknessMap.value=F.iridescenceThicknessMap,$(F.iridescenceThicknessMap,E.iridescenceThicknessMapTransform)}if(F.transmission>0){if(E.transmission.value=F.transmission,E.transmissionSamplerMap.value=I.texture,E.transmissionSamplerSize.value.set(I.width,I.height),F.transmissionMap)E.transmissionMap.value=F.transmissionMap,$(F.transmissionMap,E.transmissionMapTransform);if(E.thickness.value=F.thickness,F.thicknessMap)E.thicknessMap.value=F.thicknessMap,$(F.thicknessMap,E.thicknessMapTransform);E.attenuationDistance.value=F.attenuationDistance,E.attenuationColor.value.copy(F.attenuationColor)}if(F.anisotropy>0){if(E.anisotropyVector.value.set(F.anisotropy*Math.cos(F.anisotropyRotation),F.anisotropy*Math.sin(F.anisotropyRotation)),F.anisotropyMap)E.anisotropyMap.value=F.anisotropyMap,$(F.anisotropyMap,E.anisotropyMapTransform)}if(E.specularIntensity.value=F.specularIntensity,E.specularColor.value.copy(F.specularColor),F.specularColorMap)E.specularColorMap.value=F.specularColorMap,$(F.specularColorMap,E.specularColorMapTransform);if(F.specularIntensityMap)E.specularIntensityMap.value=F.specularIntensityMap,$(F.specularIntensityMap,E.specularIntensityMapTransform)}function k(E,F){if(F.matcap)E.matcap.value=F.matcap}function B(E,F){let I=Q.get(F).light;E.referencePosition.value.setFromMatrixPosition(I.matrixWorld),E.nearDistance.value=I.shadow.camera.near,E.farDistance.value=I.shadow.camera.far}return{refreshFogUniforms:W,refreshMaterialUniforms:Z}}function UG(J,Q,$,W){let Z={},K={};function H(I,A){let z=A.program;W.uniformBlockBinding(I,z,Z[I.id])}function Y(I,A){let z=Z[I.id];if(z===void 0)k(I),z=X(I),Z[I.id]=z,I.addEventListener("dispose",E);let _=A.program;W.updateUBOMapping(I,_);let T=Q.render.frame;if(K[I.id]!==T)U(I),K[I.id]=T}function X(I){let A=J.createBuffer(),z=I.__size,_=I.usage;return J.bindBuffer(J.UNIFORM_BUFFER,A),J.bufferData(J.UNIFORM_BUFFER,z,_),J.bindBuffer(J.UNIFORM_BUFFER,null),A}function U(I){let A=Z[I.id],z=I.uniforms,_=I.__cache;J.bindBuffer(J.UNIFORM_BUFFER,A);for(let T=0,O=z.length;T<O;T++){let L=z[T];if(Array.isArray(L))for(let y=0,l=L.length;y<l;y++)q(L[y],T,y,_);else q(L,T,0,_)}J.bindBuffer(J.UNIFORM_BUFFER,null)}function q(I,A,z,_){if(G(I,A,z,_)===!0){let{__offset:T,value:O}=I;if(Array.isArray(O)){let L=0;for(let y=0;y<O.length;y++){let l=O[y],j=B(l,!0);N(l,I.__data,L),L+=j.storage/Float32Array.BYTES_PER_ELEMENT}}else N(O,I.__data,0);J.bufferSubData(J.UNIFORM_BUFFER,T,I.__data)}}function N(I,A,z){if(typeof I==="number"||typeof I==="boolean")A[z]=I;else if(I.isMatrix3)A[z]=I.elements[0],A[z+1]=I.elements[1],A[z+2]=I.elements[2],A[z+3]=0,A[z+4]=I.elements[3],A[z+5]=I.elements[4],A[z+6]=I.elements[5],A[z+7]=0,A[z+8]=I.elements[6],A[z+9]=I.elements[7],A[z+10]=I.elements[8],A[z+11]=0;else if(ArrayBuffer.isView(I))A.set(I.subarray(0,A.length-z),z);else I.toArray(A,z)}function G(I,A,z,_){let T=I.value,O=A+"_"+z;if(Array.isArray(T)){if(_[O]===void 0)_[O]=[];let L=_[O],y=!1;for(let l=0;l<T.length;l++)if(D(T[l],L,l)===!0)y=!0;return y}return D(T,_,O)}function D(I,A,z){if(A[z]===void 0){if(typeof I==="number"||typeof I==="boolean")A[z]=I;else if(ArrayBuffer.isView(I))A[z]=I.slice();else A[z]=I.clone();return!0}else{let _=A[z];if(typeof I==="number"||typeof I==="boolean"){if(_!==I)return A[z]=I,!0}else if(ArrayBuffer.isView(I))return!0;else if(_.equals(I)===!1)return _.copy(I),!0}return!1}function k(I){let A=I.uniforms,z=0,_=16;for(let O=0,L=A.length;O<L;O++){let y=Array.isArray(A[O])?A[O]:[A[O]];for(let l=0,j=y.length;l<j;l++){let p=y[l],t=Array.isArray(p.value)?p.value:[p.value],P=Array.isArray(A[O])||Array.isArray(p.value),n=z;for(let h=0,Z0=t.length;h<Z0;h++){let d=t[h],a=B(d,P),Q0=z%_,M0=Q0%a.boundary,i=Q0+M0;if(z+=M0,i!==0&&_-i<a.storage)z+=_-i;if(h===0)n=z;z+=a.storage}let o=p.type==="int"?Int32Array:p.type==="uint"?Uint32Array:Float32Array;p.__data=new o((z-n)/Float32Array.BYTES_PER_ELEMENT),p.__offset=n}}let T=z%_;if(T>0)z+=_-T;return I.__size=z,I.__cache={},this}function B(I,A){let z={boundary:0,storage:0};if(typeof I==="number"||typeof I==="boolean")z.boundary=4,z.storage=4;else if(I.isVector2)z.boundary=8,z.storage=8;else if(I.isVector3||I.isColor)z.boundary=16,z.storage=12;else if(I.isVector4)z.boundary=16,z.storage=16;else if(I.isMatrix3)z.boundary=16,z.storage=48;else if(I.isMatrix4)z.boundary=16,z.storage=64;else if(I.isTexture)S0("WebGLRenderer: Texture samplers can not be part of an uniforms group.");else if(ArrayBuffer.isView(I))z.boundary=16,z.storage=I.byteLength;else S0("WebGLRenderer: Unsupported uniform value type.",I);if(A===!0)z.boundary=16,z.storage=Math.ceil(z.storage/16)*16;return z}function E(I){let A=I.target;A.removeEventListener("dispose",E),J.deleteBuffer(Z[A.id]),delete Z[A.id],delete K[A.id]}function F(){for(let I in Z)J.deleteBuffer(Z[I]);Z={},K={}}return{bind:H,update:Y,dispose:F}}var GG=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Q9=null;function NG(){if(Q9===null)Q9=new PQ(GG,16,16,g9,J9),Q9.name="DFG_LUT",Q9.minFilter=lJ,Q9.magFilter=lJ,Q9.wrapS=L7,Q9.wrapT=L7,Q9.generateMipmaps=!1,Q9.needsUpdate=!0;return Q9}class rQ{constructor(J={}){let{canvas:Q=yW(),context:$=null,depth:W=!0,stencil:Z=!1,alpha:K=!1,antialias:H=!1,premultipliedAlpha:Y=!0,preserveDrawingBuffer:X=!1,powerPreference:U="default",failIfMajorPerformanceCaveat:q=!1,reversedDepthBuffer:N=!1,outputBufferType:G=oJ}=J;this.isWebGLRenderer=!0;let D;if($!==null){if(typeof WebGLRenderingContext<"u"&&$ instanceof WebGLRenderingContext)throw Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");D=$.getContextAttributes().alpha}else D=K;let k=G,B=new Set([h6,f6,v6]),E=new Set([oJ,_9,T8,x9,j6,y6]),F=new Uint32Array(4),I=new Int32Array(4),A={textures:[],min:[],max:[],resolution:[]},z=null,_=null,T=[],O=[],L=null;this.domElement=Q,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=eJ,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let y=this,l=!1,j=null,p=null,t=null,P=null;this._outputColorSpace=PW;let n=0,o=0,h=null,Z0=-1,d=null,a=new EJ,Q0=new EJ,M0=null,i=new d0(0),$0=0,k0=Q.width,A0=Q.height,P0=1,R0=null,a0=null,g0=new EJ(0,0,k0,A0),f0=new EJ(0,0,k0,A0),$J=!1,l0=new U8,XJ=new y7,GJ=!1,ZJ=!1,zJ=new UJ,J0=new x,C0=new EJ,j0={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},h0=!1;function i0(){return h===null?P0:1}let S=$;function SJ(M,w){return Q.getContext(M,w)}let r0,qJ,E0,t0,T0,y0,OJ,V,R,v,e,r,K0,X0,m,c,H0,C,s,u,W0,Y0,N0;try{let M={alpha:!0,depth:W,stencil:Z,antialias:H,premultipliedAlpha:Y,preserveDrawingBuffer:X,powerPreference:U,failIfMajorPerformanceCaveat:q};if("setAttribute"in Q)Q.setAttribute("data-engine",`three.js r${h$}`);if(Q.addEventListener("webglcontextlost",F0,!1),Q.addEventListener("webglcontextrestored",w0,!1),Q.addEventListener("webglcontextcreationerror",p0,!1),S===null){if(S=SJ("webgl2",M),S===null)if(SJ("webgl2"))throw Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.");else throw Error("THREE.WebGLRenderer: Error creating WebGL context.")}_0()}catch(M){throw Q.removeEventListener("webglcontextlost",F0,!1),Q.removeEventListener("webglcontextrestored",w0,!1),Q.removeEventListener("webglcontextcreationerror",p0,!1),v0("WebGLRenderer: "+M.message),M}function _0(){if(r0=new BX(S),r0.init(),W0=new ZG(S,r0),qJ=new NX(S,r0,J,W0),E0=new $G(S,r0),qJ.reversedDepthBuffer&&N)E0.buffers.depth.setReversed(!0);p=S.createFramebuffer(),t=S.createFramebuffer(),P=S.createFramebuffer(),t0=new AX(S),T0=new lU,y0=new WG(S,r0,E0,T0,qJ,W0,t0),OJ=new VX(y),V=new PK(S),Y0=new UX(S,V),R=new zX(S,V,t0,Y0),v=new PX(S,R,V,Y0,t0),C=new _X(S,qJ,y0),m=new EX(T0),e=new mU(y,OJ,r0,qJ,Y0,m),r=new XG(y,T0),K0=new uU,X0=new aU(r0),H0=new XX(y,OJ,E0,v,D,Y),c=new QG(y,v,qJ),N0=new UG(S,t0,qJ,E0),s=new GX(S,r0,t0),u=new IX(S,r0,t0),t0.programs=e.programs,y.capabilities=qJ,y.extensions=r0,y.properties=T0,y.renderLists=K0,y.shadowMap=c,y.state=E0,y.info=t0}if(k!==oJ)L=new wX(k,Q.width,Q.height,H,W,Z);let I0=new PZ(y,S);this.xr=I0,this.getContext=function(){return S},this.getContextAttributes=function(){return S.getContextAttributes()},this.forceContextLoss=function(){let M=r0.get("WEBGL_lose_context");if(M)M.loseContext()},this.forceContextRestore=function(){let M=r0.get("WEBGL_lose_context");if(M)M.restoreContext()},this.getPixelRatio=function(){return P0},this.setPixelRatio=function(M){if(M===void 0)return;P0=M,this.setSize(k0,A0,!1)},this.getSize=function(M){return M.set(k0,A0)},this.setSize=function(M,w,g=!0){if(I0.isPresenting){S0("WebGLRenderer: Can't change size while VR device is presenting.");return}if(k0=M,A0=w,Q.width=Math.floor(M*P0),Q.height=Math.floor(w*P0),g===!0)Q.style.width=M+"px",Q.style.height=w+"px";if(L!==null)L.setSize(Q.width,Q.height);this.setViewport(0,0,M,w)},this.getDrawingBufferSize=function(M){return M.set(k0*P0,A0*P0).floor()},this.setDrawingBufferSize=function(M,w,g){k0=M,A0=w,P0=g,Q.width=Math.floor(M*g),Q.height=Math.floor(w*g),this.setViewport(0,0,M,w)},this.setEffects=function(M){if(k===oJ){v0("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(M){for(let w=0;w<M.length;w++)if(M[w].isOutputPass===!0){S0("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}L.setEffects(M||[])},this.getCurrentViewport=function(M){return M.copy(a)},this.getViewport=function(M){return M.copy(g0)},this.setViewport=function(M,w,g,f){if(M.isVector4)g0.set(M.x,M.y,M.z,M.w);else g0.set(M,w,g,f);E0.viewport(a.copy(g0).multiplyScalar(i0()).round())},this.getScissor=function(M){return M.copy(f0)},this.setScissor=function(M,w,g,f){if(M.isVector4)f0.set(M.x,M.y,M.z,M.w);else f0.set(M,w,g,f);E0.scissor(Q0.copy(f0).multiplyScalar(i0()).round())},this.getScissorTest=function(){return $J},this.setScissorTest=function(M){E0.setScissorTest($J=M)},this.setOpaqueSort=function(M){R0=M},this.setTransparentSort=function(M){a0=M},this.getClearColor=function(M){return M.copy(H0.getClearColor())},this.setClearColor=function(){H0.setClearColor(...arguments)},this.getClearAlpha=function(){return H0.getClearAlpha()},this.setClearAlpha=function(){H0.setClearAlpha(...arguments)},this.clear=function(M=!0,w=!0,g=!0){let f=0;if(M){let b=!1;if(h!==null){let G0=h.texture.format;b=B.has(G0)}if(b){let G0=h.texture.type,L0=E.has(G0),U0=H0.getClearColor(),O0=H0.getClearAlpha(),z0=U0.r,x0=U0.g,u0=U0.b;if(L0)F[0]=z0,F[1]=x0,F[2]=u0,F[3]=O0,S.clearBufferuiv(S.COLOR,0,F);else I[0]=z0,I[1]=x0,I[2]=u0,I[3]=O0,S.clearBufferiv(S.COLOR,0,I)}else f|=S.COLOR_BUFFER_BIT}if(w)f|=S.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0);if(g)f|=S.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295);if(f!==0)S.clear(f)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(M){M.setRenderer(this),j=M},this.dispose=function(){Q.removeEventListener("webglcontextlost",F0,!1),Q.removeEventListener("webglcontextrestored",w0,!1),Q.removeEventListener("webglcontextcreationerror",p0,!1),H0.dispose(),K0.dispose(),X0.dispose(),y0.dispose(),T0.dispose(),OJ.dispose(),v.dispose(),R.dispose(),Y0.dispose(),N0.dispose(),e.dispose(),I0.dispose(),I0.removeEventListener("sessionstart",tQ),I0.removeEventListener("sessionend",eQ),T9.stop()};function F0(M){M.preventDefault(),VQ("WebGLRenderer: Context Lost."),l=!0}function w0(){VQ("WebGLRenderer: Context Restored."),l=!1;let M=t0.autoReset,w=c.enabled,g=c.autoUpdate,f=c.needsUpdate,b=c.type;_0(),t0.autoReset=M,c.enabled=w,c.autoUpdate=g,c.needsUpdate=f,c.type=b}function p0(M){v0("WebGLRenderer: A WebGL context could not be created. Reason: ",M.statusMessage)}function D0(M){let w=M.target;w.removeEventListener("dispose",D0),WJ(w)}function WJ(M){kJ(M),T0.remove(M)}function kJ(M){let w=T0.get(M).programs;if(w!==void 0){if(w.forEach(function(g){e.releaseProgram(g)}),M.isShaderMaterial)e.releaseShaderCache(M)}}this.renderBufferDirect=function(M,w,g,f,b,G0){if(w===null)w=j0;let L0=b.isMesh&&b.matrixWorld.determinantAffine()<0,U0=yZ(M,w,g,f,b);E0.setMaterial(f,L0);let O0=g.index,z0=1;if(f.wireframe===!0){if(O0=R.getWireframeAttribute(g),O0===void 0)return;z0=2}let x0=g.drawRange,u0=g.attributes.position,V0=x0.start*z0,c0=(x0.start+x0.count)*z0;if(G0!==null)V0=Math.max(V0,G0.start*z0),c0=Math.min(c0,(G0.start+G0.count)*z0);if(O0!==null)V0=Math.max(V0,0),c0=Math.min(c0,O0.count);else if(u0!==void 0&&u0!==null)V0=Math.max(V0,0),c0=Math.min(c0,u0.count);let FJ=c0-V0;if(FJ<0||FJ===1/0)return;Y0.setup(b,f,U0,g,O0);let YJ,KJ=s;if(O0!==null)YJ=V.get(O0),KJ=u,KJ.setIndex(YJ);if(b.isMesh)if(f.wireframe===!0)E0.setLineWidth(f.wireframeLinewidth*i0()),KJ.setMode(S.LINES);else KJ.setMode(S.TRIANGLES);else if(b.isLine){let IJ=f.linewidth;if(IJ===void 0)IJ=1;if(E0.setLineWidth(IJ*i0()),b.isLineSegments)KJ.setMode(S.LINES);else if(b.isLineLoop)KJ.setMode(S.LINE_LOOP);else KJ.setMode(S.LINE_STRIP)}else if(b.isPoints)KJ.setMode(S.POINTS);else if(b.isSprite)KJ.setMode(S.TRIANGLES);if(b.isBatchedMesh)if(!r0.get("WEBGL_multi_draw")){let{_multiDrawStarts:IJ,_multiDrawCounts:B0,_multiDrawCount:jJ}=b,e0=O0?V.get(O0).bytesPerElement:1,S9=T0.get(f).currentProgram.getUniforms();for(let AJ=0;AJ<jJ;AJ++)S9.setValue(S,"_gl_DrawID",AJ),KJ.render(IJ[AJ]/e0,B0[AJ])}else KJ.renderMultiDraw(b._multiDrawStarts,b._multiDrawCounts,b._multiDrawCount);else if(b.isInstancedMesh)KJ.renderInstances(V0,FJ,b.count);else if(g.isInstancedBufferGeometry){let IJ=g._maxInstanceCount!==void 0?g._maxInstanceCount:1/0,B0=Math.min(g.instanceCount,IJ);KJ.renderInstances(V0,FJ,B0)}else KJ.render(V0,FJ)};function W9(M,w,g,f){if(j!==null&&M.isNodeMaterial)j.setObject(f,M);if(GJ===!0)m.setState(M,g,!1);if(M.transparent===!0&&M.side===tJ&&M.forceSinglePass===!1)M.side=vJ,M.needsUpdate=!0,M8(M,w,f),M.side=N8,M.needsUpdate=!0,M8(M,w,f),M.side=tJ;else M8(M,w,f)}this.compile=function(M,w,g=null){if(g===null)g=M;if(j!==null)j.renderStart(M,w,g);if(_=X0.get(g),_.init(w),O.push(_),g.traverseVisible(function(b){if(b.isLight&&b.layers.test(w.layers)){if(_.pushLight(b),b.castShadow)_.pushShadow(b)}}),M!==g)M.traverseVisible(function(b){if(b.isLight&&b.layers.test(w.layers)){if(_.pushLight(b),b.castShadow)_.pushShadow(b)}});if(_.setupLights(),j!==null)j.updateLights(_.state.lightsArray);if(ZJ=this.localClippingEnabled,GJ=m.init(this.clippingPlanes,ZJ),GJ===!0)m.setGlobalState(this.clippingPlanes,w);if(j!==null)c.render(_.state.shadowsArray,g,w);let f=new Set;if(M.traverse(function(b){if(!(b.isMesh||b.isPoints||b.isLine||b.isSprite))return;let G0=b.material;if(G0)if(Array.isArray(G0))for(let L0=0;L0<G0.length;L0++){let U0=G0[L0];W9(U0,g,w,b),f.add(U0)}else W9(G0,g,w,b),f.add(G0)}),_=O.pop(),j!==null)j.renderEnd();return f},this.compileAsync=function(M,w,g=null){let f=this.compile(M,w,g);return new Promise((b)=>{function G0(){if(f.forEach(function(L0){let O0=T0.get(L0).currentProgram;if(O0===void 0||O0.isReady())f.delete(L0)}),f.size===0){b(M);return}setTimeout(G0,10)}if(r0.get("KHR_parallel_shader_compile")!==null)G0();else setTimeout(G0,10)})};let s7=null;function SZ(M){if(s7)s7(M)}function tQ(){T9.stop()}function eQ(){T9.start()}let T9=new NZ;if(T9.setAnimationLoop(SZ),typeof self<"u")T9.setContext(self);this.setAnimationLoop=function(M){s7=M,I0.setAnimationLoop(M),M===null?T9.stop():T9.start()},I0.addEventListener("sessionstart",tQ),I0.addEventListener("sessionend",eQ),this.render=function(M,w){if(w!==void 0&&w.isCamera!==!0){v0("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(l===!0)return;if(j!==null)j.renderStart(M,w);let g=I0.enabled===!0&&I0.isPresenting===!0,f=L!==null&&(h===null||g)&&L.begin(y,h);if(M.matrixWorldAutoUpdate===!0)M.updateMatrixWorld();if(w.parent===null&&w.matrixWorldAutoUpdate===!0)w.updateMatrixWorld();if(I0.enabled===!0&&I0.isPresenting===!0&&(L===null||L.isCompositing()===!1)){if(I0.cameraAutoUpdate===!0)I0.updateCamera(w);w=I0.getCamera()}if(M.isScene===!0)M.onBeforeRender(y,M,w,h);if(_=X0.get(M,O.length),_.init(w),_.state.textureUnits=y0.getTextureUnits(),O.push(_),zJ.multiplyMatrices(w.projectionMatrix,w.matrixWorldInverse),w.isArrayCamera)XJ.setFromArrayCamera(w);else l0.setFromProjectionMatrix(zJ,LQ,w.reversedDepth);if(ZJ=this.localClippingEnabled,GJ=m.init(this.clippingPlanes,ZJ),z=K0.get(M,T.length),z.init(),T.push(z),this.info.render.frame++,I0.enabled===!0&&I0.isPresenting===!0){let L0=y.xr.getDepthSensingMesh();if(L0!==null)i7(L0,w,-1/0,y.sortObjects)}if(i7(M,w,0,y.sortObjects),z.finish(),j!==null)j.updateLights(_.state.lightsArray);if(y.sortObjects===!0)z.sort(R0,a0);if(h0=I0.enabled===!1||I0.isPresenting===!1||I0.hasDepthSensing()===!1,h0)H0.addToRenderList(z,M);if(this.info.autoReset===!0)this.info.reset();if(GJ===!0)m.beginShadows();let b=_.state.shadowsArray;if(c.render(b,M,w),GJ===!0)m.endShadows();if((f&&L.hasRenderPass())===!1){let{opaque:L0,transmissive:U0}=z;if(_.setupLights(),w.isArrayCamera){let O0=w.cameras;if(U0.length>0)for(let z0=0,x0=O0.length;z0<x0;z0++){let u0=O0[z0];Q$(L0,U0,M,u0)}if(h0)H0.render(M);for(let z0=0,x0=O0.length;z0<x0;z0++){let u0=O0[z0];J$(z,M,u0,u0.viewport)}}else{if(U0.length>0)Q$(L0,U0,M,w);if(h0)H0.render(M);J$(z,M,w)}}if(h!==null&&o===0)y0.updateMultisampleRenderTarget(h),y0.updateRenderTargetMipmap(h);if(f)L.end(y);if(M.isScene===!0)M.onAfterRender(y,M,w);if(Y0.resetDefaultState(),Z0=-1,d=null,O.pop(),O.length>0){if(_=O[O.length-1],y0.setTextureUnits(_.state.textureUnits),GJ===!0)m.setGlobalState(y.clippingPlanes,_.state.camera)}else _=null;if(T.pop(),T.length>0)z=T[T.length-1];else z=null;if(j!==null)j.renderEnd()};function i7(M,w,g,f){if(M.visible===!1)return;if(M.layers.test(w.layers)){if(M.isGroup)g=M.renderOrder;else if(M.isLOD){if(M.autoUpdate===!0)M.update(w)}else if(M.isLight){if(_.pushLight(M),M.castShadow)_.pushShadow(M)}else if(M.isSprite){let L0=w.isArrayCamera?XJ:l0;if(!M.frustumCulled||M.intersectsFrustum(L0)){if(f)C0.setFromMatrixPosition(M.matrixWorld).applyMatrix4(zJ);let U0=v.update(M),O0=M.material;if(O0.visible)z.push(M,U0,O0,g,C0.z,null,w)}}else if(M.isMesh||M.isLine||M.isPoints){let L0=w.isArrayCamera?XJ:l0;if(!M.frustumCulled||M.intersectsFrustum(L0)){let U0=v.update(M),O0=M.material;if(f){if(M.boundingSphere!==void 0){if(M.boundingSphere===null)M.computeBoundingSphere();C0.copy(M.boundingSphere.center)}else{if(U0.boundingSphere===null)U0.computeBoundingSphere();C0.copy(U0.boundingSphere.center)}C0.applyMatrix4(M.matrixWorld).applyMatrix4(zJ)}if(Array.isArray(O0)){let z0=U0.groups;for(let x0=0,u0=z0.length;x0<u0;x0++){let V0=z0[x0],c0=O0[V0.materialIndex];if(c0&&c0.visible)z.push(M,U0,c0,g,C0.z,V0,w)}}else if(O0.visible)z.push(M,U0,O0,g,C0.z,null,w)}}}let G0=M.children;for(let L0=0,U0=G0.length;L0<U0;L0++)i7(G0[L0],w,g,f)}function J$(M,w,g,f){let{opaque:b,transmissive:G0,transparent:L0}=M;if(_.setupLightsView(g),GJ===!0)m.setGlobalState(y.clippingPlanes,g);if(f)E0.viewport(a.copy(f));if(b.length>0)d8(b,w,g);if(G0.length>0)d8(G0,w,g);if(L0.length>0)d8(L0,w,g);E0.buffers.depth.setTest(!0),E0.buffers.depth.setMask(!0),E0.buffers.color.setMask(!0),E0.setPolygonOffset(!1)}function Q$(M,w,g,f){if((g.isScene===!0?g.overrideMaterial:null)!==null)return;if(_.state.transmissionRenderTarget[f.id]===void 0){let V0=r0.has("EXT_color_buffer_half_float")||r0.has("EXT_color_buffer_float");_.state.transmissionRenderTarget[f.id]=new dJ(1,1,{generateMipmaps:!0,type:V0?J9:oJ,minFilter:A9,samples:Math.max(4,qJ.samples),stencilBuffer:Z,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:n0.workingColorSpace})}let G0=_.state.transmissionRenderTarget[f.id],L0=f.viewport||a;G0.setSize(L0.z*y.transmissionResolutionScale,L0.w*y.transmissionResolutionScale);let U0=y.getRenderTarget(),O0=y.getActiveCubeFace(),z0=y.getActiveMipmapLevel();if(y.setRenderTarget(G0),y.getClearColor(i),$0=y.getClearAlpha(),$0<1)y.setClearColor(16777215,0.5);if(y.clear(),h0)H0.render(g);let x0=y.toneMapping;y.toneMapping=eJ;let u0=f.viewport;if(f.viewport!==void 0)f.viewport=void 0;if(_.setupLightsView(f),GJ===!0)m.setGlobalState(y.clippingPlanes,f);if(d8(M,g,f),y0.updateMultisampleRenderTarget(G0),y0.updateRenderTargetMipmap(G0),r0.has("WEBGL_multisampled_render_to_texture")===!1){let V0=!1;for(let c0=0,FJ=w.length;c0<FJ;c0++){let YJ=w[c0],{object:KJ,geometry:IJ,material:B0,group:jJ}=YJ;if(B0.side===tJ&&KJ.layers.test(f.layers)){let e0=B0.side;B0.side=vJ,B0.needsUpdate=!0,$$(KJ,g,f,IJ,B0,jJ),B0.side=e0,B0.needsUpdate=!0,V0=!0}}if(V0===!0)y0.updateMultisampleRenderTarget(G0),y0.updateRenderTargetMipmap(G0)}if(y.setRenderTarget(U0,O0,z0),y.setClearColor(i,$0),u0!==void 0)f.viewport=u0;y.toneMapping=x0}function d8(M,w,g){let f=w.isScene===!0?w.overrideMaterial:null;for(let b=0,G0=M.length;b<G0;b++){let L0=M[b],{object:U0,geometry:O0,group:z0}=L0,x0=L0.material;if(x0.allowOverride===!0&&f!==null)x0=f;if(U0.layers.test(g.layers))$$(U0,w,g,O0,x0,z0)}}function $$(M,w,g,f,b,G0){if(j!==null&&b.isNodeMaterial)j.setObject(M,b);if(M.onBeforeRender(y,w,g,f,b,G0),M.modelViewMatrix.multiplyMatrices(g.matrixWorldInverse,M.matrixWorld),M.normalMatrix.getNormalMatrix(M.modelViewMatrix),b.onBeforeRender(y,w,g,f,M,G0),b.transparent===!0&&b.side===tJ&&b.forceSinglePass===!1)b.side=vJ,b.needsUpdate=!0,y.renderBufferDirect(g,w,f,b,M,G0),b.side=N8,b.needsUpdate=!0,y.renderBufferDirect(g,w,f,b,M,G0),b.side=tJ;else y.renderBufferDirect(g,w,f,b,M,G0);M.onAfterRender(y,w,g,f,b,G0)}function W$(M){let w=0;for(let g of M)if(g.texture!==null)w++;return w}function M8(M,w,g){if(w.isScene!==!0)w=j0;let f=T0.get(M),b=_.state.lights,G0=_.state.shadowsArray,L0=b.state.version,U0=e.getParameters(M,b.state,G0,w,g,_.state.lightProbeGridArray),O0=e.getProgramCacheKey(U0),z0=f.programs;f.environment=M.isMeshStandardMaterial||M.isMeshLambertMaterial||M.isMeshPhongMaterial?w.environment:null,f.fog=w.fog;let x0=M.isMeshStandardMaterial||M.isMeshLambertMaterial&&!M.envMap||M.isMeshPhongMaterial&&!M.envMap;if(f.envMap=OJ.get(M.envMap||f.environment,x0),f.envMapRotation=f.environment!==null&&M.envMap===null?w.environmentRotation:M.envMapRotation,z0===void 0)M.addEventListener("dispose",D0),z0=new Map,f.programs=z0,f.programVariants=new Map;let u0=z0.get(O0);if(u0!==void 0){if(f.currentProgram===u0&&f.lightsStateVersion===L0)return K$(M,U0),u0}else{if(U0.uniforms=e.getUniforms(M),j!==null&&M.isNodeMaterial)j.build(M,g,U0);M.onBeforeCompile(U0,y),u0=e.acquireProgram(U0,O0),z0.set(O0,u0),f.uniforms=U0.uniforms}let V0=f.uniforms;if(!M.isShaderMaterial&&!M.isRawShaderMaterial||M.clipping===!0)V0.clippingPlanes=m.uniform;if(K$(M,U0),f.needsLights=fZ(M),f.lightsStateVersion=L0,f.needsLights)V0.ambientLightColor.value=b.state.ambient,V0.lightProbe.value=b.state.probe,V0.sunLights.value=b.state.sun,V0.sunLightShadows.value=b.state.sunShadow,V0.directionalLights.value=b.state.directional,V0.directionalLightShadows.value=b.state.directionalShadow,V0.spotLights.value=b.state.spot,V0.spotLightShadows.value=b.state.spotShadow,V0.rectAreaLights.value=b.state.rectArea,V0.ltc_1.value=b.state.rectAreaLTC1,V0.ltc_2.value=b.state.rectAreaLTC2,V0.pointLights.value=b.state.point,V0.pointLightShadows.value=b.state.pointShadow,V0.hemisphereLights.value=b.state.hemi,V0.sunShadowMatrix.value=b.state.sunShadowMatrix,V0.sunShadowCascade.value=b.state.sunShadowCascade,V0.directionalShadowMatrix.value=b.state.directionalShadowMatrix,V0.spotLightMatrix.value=b.state.spotLightMatrix,V0.spotLightMap.value=b.state.spotLightMap,V0.pointShadowMatrix.value=b.state.pointShadowMatrix;return f.numLightProbeGrids=W$(_.state.lightProbeGridArray),f.currentProgram=u0,f.uniformsList=null,u0}function jZ(M,w,g,f,b){let G0=T0.get(M),L0=G0.currentProgram.id+","+f+","+b,U0=G0.programVariants.get(L0);if(U0===void 0)U0=M8(M,w,g),G0.programVariants.set(L0,U0);else G0.currentProgram=U0,G0.uniformsList=null,G0.outputColorSpace=f,G0.toneMapping=b;return U0}function Z$(M){if(M.uniformsList===null){let w=M.currentProgram.getUniforms();M.uniformsList=m8.seqWithValue(w.seq,M.uniforms)}return M.uniformsList}function K$(M,w){let g=T0.get(M);g.outputColorSpace=w.outputColorSpace,g.batching=w.batching,g.batchingColor=w.batchingColor,g.instancing=w.instancing,g.instancingColor=w.instancingColor,g.instancingMorph=w.instancingMorph,g.skinning=w.skinning,g.morphTargets=w.morphTargets,g.morphNormals=w.morphNormals,g.morphColors=w.morphColors,g.morphTargetsCount=w.morphTargetsCount,g.numClippingPlanes=w.numClippingPlanes,g.numIntersection=w.numClipIntersection,g.vertexAlphas=w.vertexAlphas,g.vertexTangents=w.vertexTangents,g.toneMapping=w.toneMapping}function yZ(M,w,g,f,b){if(w.isScene!==!0)w=j0;y0.resetTextureUnits();let G0=w.fog,L0=f.isMeshStandardMaterial||f.isMeshLambertMaterial||f.isMeshPhongMaterial?w.environment:null,U0=h===null?y.outputColorSpace:h.isXRRenderTarget===!0?h.texture.colorSpace:n0.workingColorSpace,O0=f.isMeshStandardMaterial||f.isMeshLambertMaterial&&!f.envMap||f.isMeshPhongMaterial&&!f.envMap,z0=OJ.get(f.envMap||L0,O0),x0=f.vertexColors===!0&&!!g.attributes.color&&g.attributes.color.itemSize===4,u0=!!g.attributes.tangent&&(!!f.normalMap||f.anisotropy>0),V0=!!g.morphAttributes.position,c0=!!g.morphAttributes.normal,FJ=!!g.morphAttributes.color,YJ=eJ;if(f.toneMapped){if(h===null||h.isXRRenderTarget===!0)YJ=y.toneMapping}let KJ=g.morphAttributes.position||g.morphAttributes.normal||g.morphAttributes.color,IJ=KJ!==void 0?KJ.length:0,B0=T0.get(f),jJ=_.state.lights;if(GJ===!0){if(ZJ===!0||M!==d){let NJ=M===d&&f.id===Z0;m.setState(f,M,NJ)}}let e0=!1,S9=!1;if(f.version===B0.__version){if(B0.needsLights&&B0.lightsStateVersion!==jJ.state.version)e0=!0;else if(b.isBatchedMesh&&B0.batching===!1)e0=!0;else if(!b.isBatchedMesh&&B0.batching===!0)e0=!0;else if(b.isBatchedMesh&&B0.batchingColor===!0&&b._colorsTexture===null)e0=!0;else if(b.isBatchedMesh&&B0.batchingColor===!1&&b._colorsTexture!==null)e0=!0;else if(b.isInstancedMesh&&B0.instancing===!1)e0=!0;else if(!b.isInstancedMesh&&B0.instancing===!0)e0=!0;else if(b.isSkinnedMesh&&B0.skinning===!1)e0=!0;else if(!b.isSkinnedMesh&&B0.skinning===!0)e0=!0;else if(b.isInstancedMesh&&B0.instancingColor===!0&&b.instanceColor===null)e0=!0;else if(b.isInstancedMesh&&B0.instancingColor===!1&&b.instanceColor!==null)e0=!0;else if(b.isInstancedMesh&&B0.instancingMorph===!0&&b.morphTexture===null)e0=!0;else if(b.isInstancedMesh&&B0.instancingMorph===!1&&b.morphTexture!==null)e0=!0;else if(B0.envMap!==z0)e0=!0;else if(f.fog===!0&&B0.fog!==G0)e0=!0;else if(B0.numClippingPlanes!==void 0&&(B0.numClippingPlanes!==m.numPlanes||B0.numIntersection!==m.numIntersection))e0=!0;else if(B0.vertexAlphas!==x0)e0=!0;else if(B0.vertexTangents!==u0)e0=!0;else if(B0.morphTargets!==V0)e0=!0;else if(B0.morphNormals!==c0)e0=!0;else if(B0.morphColors!==FJ)e0=!0;else if(B0.morphTargetsCount!==IJ)e0=!0;else if(B0.numLightProbeGrids!==W$(_.state.lightProbeGridArray))e0=!0;else if(B0.outputColorSpace!==U0||B0.toneMapping!==YJ)S9=!0}else e0=!0,B0.__version=f.version;let AJ=B0.currentProgram;if(e0===!0||S9===!0){if(AJ=S9===!0?jZ(f,w,b,U0,YJ):M8(f,w,b),j&&f.isNodeMaterial)j.onUpdateProgram(f,AJ,B0)}let u8=!1,R9=!1,j9=!1,o0=AJ.getUniforms(),BJ=B0.uniforms;if(E0.useProgram(AJ.program))u8=!0,R9=!0,j9=!0;if(f.id!==Z0)Z0=f.id,R9=!0;if(u8||d!==M){if(E0.buffers.depth.getReversed()&&M.reversedDepth!==!0)M._reversedDepth=!0,M.updateProjectionMatrix();o0.setValue(S,"projectionMatrix",M.projectionMatrix),o0.setValue(S,"viewMatrix",M.matrixWorldInverse);let LJ=o0.map.cameraPosition;if(LJ!==void 0)LJ.setValue(S,J0.setFromMatrixPosition(M.matrixWorld));if(qJ.logarithmicDepthBuffer)o0.setValue(S,"logDepthBufFC",2/(Math.log(M.far+1)/Math.LN2));if(f.isMeshPhongMaterial||f.isMeshToonMaterial||f.isMeshLambertMaterial||f.isMeshBasicMaterial||f.isMeshStandardMaterial||f.isShaderMaterial)o0.setValue(S,"isOrthographic",M.isOrthographicCamera===!0);if(d!==M)d=M,R9=!0,j9=!0}if(B0.needsLights){if(jJ.state.sunShadowMap.length>0)o0.setValue(S,"sunShadowMap",jJ.state.sunShadowMap,y0);if(jJ.state.directionalShadowMap.length>0)o0.setValue(S,"directionalShadowMap",jJ.state.directionalShadowMap,y0);if(jJ.state.spotShadowMap.length>0)o0.setValue(S,"spotShadowMap",jJ.state.spotShadowMap,y0);if(jJ.state.pointShadowMap.length>0)o0.setValue(S,"pointShadowMap",jJ.state.pointShadowMap,y0)}if(b.isSkinnedMesh){o0.setOptional(S,b,"bindMatrix"),o0.setOptional(S,b,"bindMatrixInverse");let NJ=b.skeleton;if(NJ){if(NJ.boneTexture===null)NJ.computeBoneTexture();o0.setValue(S,"boneTexture",NJ.boneTexture,y0)}}if(b.isBatchedMesh){if(o0.setOptional(S,b,"batchingTexture"),o0.setValue(S,"batchingTexture",b._matricesTexture,y0),o0.setOptional(S,b,"batchingIdTexture"),o0.setValue(S,"batchingIdTexture",b._indirectTexture,y0),o0.setOptional(S,b,"batchingColorTexture"),b._colorsTexture!==null)o0.setValue(S,"batchingColorTexture",b._colorsTexture,y0)}let cJ=g.morphAttributes;if(cJ.position!==void 0||cJ.normal!==void 0||cJ.color!==void 0)C.update(b,g,AJ);if(R9||B0.receiveShadow!==b.receiveShadow)B0.receiveShadow=b.receiveShadow,o0.setValue(S,"receiveShadow",b.receiveShadow);if((f.isMeshStandardMaterial||f.isMeshLambertMaterial||f.isMeshPhongMaterial)&&f.envMap===null&&w.environment!==null)BJ.envMapIntensity.value=w.environmentIntensity;if(BJ.dfgLUT!==void 0)BJ.dfgLUT.value=NG();if(R9){if(o0.setValue(S,"toneMappingExposure",y.toneMappingExposure),B0.needsLights)vZ(BJ,j9);if(G0&&f.fog===!0)r.refreshFogUniforms(BJ,G0);if(r.refreshMaterialUniforms(BJ,f,P0,A0,_.state.transmissionRenderTarget[M.id]),B0.needsLights&&B0.numLightProbeGrids>0){let NJ=A,LJ=0;for(let Z9 of _.state.lightProbeGridArray){if(Z9.texture===null)continue;NJ.textures[LJ]=Z9.texture,NJ.min[LJ]=Z9.boundingBox.min,NJ.max[LJ]=Z9.boundingBox.max,NJ.resolution[LJ]=Z9.resolution,LJ++}for(let Z9 in NJ)NJ[Z9].length=LJ;BJ.probesSH.value=NJ.textures,BJ.probesMin.value=NJ.min,BJ.probesMax.value=NJ.max,BJ.probesResolution.value=NJ.resolution}m8.upload(S,Z$(B0),BJ,y0)}if(f.isShaderMaterial&&f.uniformsNeedUpdate===!0)m8.upload(S,Z$(B0),BJ,y0),f.uniformsNeedUpdate=!1;if(f.isSpriteMaterial)o0.setValue(S,"center",b.center);if(o0.setValue(S,"modelViewMatrix",b.modelViewMatrix),o0.setValue(S,"normalMatrix",b.normalMatrix),o0.setValue(S,"modelMatrix",b.matrixWorld),f.uniformsGroups!==void 0){let NJ=f.uniformsGroups;for(let LJ=0,Z9=NJ.length;LJ<Z9;LJ++){let Y$=NJ[LJ];N0.update(Y$,AJ),N0.bind(Y$,AJ)}}return AJ}function vZ(M,w){M.ambientLightColor.needsUpdate=w,M.lightProbe.needsUpdate=w,M.sunLights.needsUpdate=w,M.sunLightShadows.needsUpdate=w,M.directionalLights.needsUpdate=w,M.directionalLightShadows.needsUpdate=w,M.pointLights.needsUpdate=w,M.pointLightShadows.needsUpdate=w,M.spotLights.needsUpdate=w,M.spotLightShadows.needsUpdate=w,M.rectAreaLights.needsUpdate=w,M.hemisphereLights.needsUpdate=w}function fZ(M){return M.isMeshLambertMaterial||M.isMeshToonMaterial||M.isMeshPhongMaterial||M.isMeshStandardMaterial||M.isShadowMaterial||M.isShaderMaterial&&M.lights===!0}this.getActiveCubeFace=function(){return n},this.getActiveMipmapLevel=function(){return o},this.getRenderTarget=function(){return h},this.setRenderTargetTextures=function(M,w,g){let f=T0.get(M);if(f.__autoAllocateDepthBuffer=M.resolveDepthBuffer===!1,f.__autoAllocateDepthBuffer===!1)f.__useRenderToTexture=!1;T0.get(M.texture).__webglTexture=w,T0.get(M.depthTexture).__webglTexture=f.__autoAllocateDepthBuffer?void 0:g,f.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(M,w){let g=T0.get(M);g.__webglFramebuffer=w,g.__useDefaultFramebuffer=w===void 0},this.setRenderTarget=function(M,w=0,g=0){h=M,n=w,o=g;let f=null,b=!1,G0=!1;if(M){let U0=T0.get(M);if(U0.__useDefaultFramebuffer!==void 0){E0.bindFramebuffer(S.FRAMEBUFFER,U0.__webglFramebuffer),a.copy(M.viewport),Q0.copy(M.scissor),M0=M.scissorTest,E0.viewport(a),E0.scissor(Q0),E0.setScissorTest(M0),Z0=-1;return}else if(U0.__webglFramebuffer===void 0)y0.setupRenderTarget(M);else if(U0.__hasExternalTextures)y0.rebindTextures(M,T0.get(M.texture).__webglTexture,T0.get(M.depthTexture).__webglTexture);else if(M.depthBuffer){let x0=M.depthTexture;if(U0.__boundDepthTexture!==x0){if(x0!==null&&T0.has(x0)&&(M.width!==x0.image.width||M.height!==x0.image.height))throw Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");y0.setupDepthRenderbuffer(M)}}let O0=M.texture;if(O0.isData3DTexture||O0.isDataArrayTexture||O0.isCompressedArrayTexture)G0=!0;let z0=T0.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget){if(Array.isArray(z0[w]))f=z0[w][g];else f=z0[w];b=!0}else if(M.samples>0&&y0.useMultisampledRTT(M)===!1)f=T0.get(M).__webglMultisampledFramebuffer;else if(Array.isArray(z0))f=z0[g];else f=z0;a.copy(M.viewport),Q0.copy(M.scissor),M0=M.scissorTest}else a.copy(g0).multiplyScalar(P0).floor(),Q0.copy(f0).multiplyScalar(P0).floor(),M0=$J;if(g!==0)f=p;if(E0.bindFramebuffer(S.FRAMEBUFFER,f))E0.drawBuffers(M,f);if(E0.viewport(a),E0.scissor(Q0),E0.setScissorTest(M0),b){let U0=T0.get(M.texture);S.framebufferTexture2D(S.FRAMEBUFFER,S.COLOR_ATTACHMENT0,S.TEXTURE_CUBE_MAP_POSITIVE_X+w,U0.__webglTexture,g)}else if(G0){let U0=w;for(let O0=0;O0<M.textures.length;O0++){let z0=T0.get(M.textures[O0]);S.framebufferTextureLayer(S.FRAMEBUFFER,S.COLOR_ATTACHMENT0+O0,z0.__webglTexture,g,U0)}}else if(M!==null&&g!==0){let U0=T0.get(M.texture);S.framebufferTexture2D(S.FRAMEBUFFER,S.COLOR_ATTACHMENT0,S.TEXTURE_2D,U0.__webglTexture,g)}Z0=-1};function H$(M){let w=T0.get(M);if(w.__readFormat!==M.format||w.__readType!==M.type)w.__readFormat=M.format,w.__readType=M.type,w.__formatReadable=qJ.textureFormatReadable(M.format),w.__typeReadable=qJ.textureTypeReadable(M.type);return w}if(this.readRenderTargetPixels=function(M,w,g,f,b,G0,L0,U0=0){if(!(M&&M.isWebGLRenderTarget)){v0("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let O0=T0.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&L0!==void 0){if(O0=O0[L0],Array.isArray(O0))O0=O0[0]}if(O0){E0.bindFramebuffer(S.FRAMEBUFFER,O0);try{let z0=M.textures[U0],x0=z0.format,u0=z0.type;if(M.textures.length>1)S.readBuffer(S.COLOR_ATTACHMENT0+U0);let V0=H$(z0);if(V0.__formatReadable===!1){v0("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(V0.__typeReadable===!1){v0("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}if(w>=0&&w<=M.width-f&&(g>=0&&g<=M.height-b))S.readPixels(w,g,f,b,W0.convert(x0),W0.convert(u0),G0)}finally{let z0=h!==null?T0.get(h).__webglFramebuffer:null;E0.bindFramebuffer(S.FRAMEBUFFER,z0)}}},this.readRenderTargetPixelsAsync=async function(M,w,g,f,b,G0,L0,U0=0){if(!(M&&M.isWebGLRenderTarget))throw Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let O0=T0.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&L0!==void 0){if(O0=O0[L0],Array.isArray(O0))O0=O0[0]}if(O0)if(w>=0&&w<=M.width-f&&(g>=0&&g<=M.height-b)){E0.bindFramebuffer(S.FRAMEBUFFER,O0);let z0=M.textures[U0],x0=z0.format,u0=z0.type;if(M.textures.length>1)S.readBuffer(S.COLOR_ATTACHMENT0+U0);let V0=H$(z0);if(V0.__formatReadable===!1)throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(V0.__typeReadable===!1)throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let c0=S.createBuffer();S.bindBuffer(S.PIXEL_PACK_BUFFER,c0),S.bufferData(S.PIXEL_PACK_BUFFER,G0.byteLength,S.STREAM_READ),S.readPixels(w,g,f,b,W0.convert(x0),W0.convert(u0),0),S.bindBuffer(S.PIXEL_PACK_BUFFER,null);let FJ=h!==null?T0.get(h).__webglFramebuffer:null;E0.bindFramebuffer(S.FRAMEBUFFER,FJ);let YJ=S.fenceSync(S.SYNC_GPU_COMMANDS_COMPLETE,0);return S.flush(),await fW(S,YJ,4),S.bindBuffer(S.PIXEL_PACK_BUFFER,c0),S.getBufferSubData(S.PIXEL_PACK_BUFFER,0,G0),S.bindBuffer(S.PIXEL_PACK_BUFFER,null),S.deleteBuffer(c0),S.deleteSync(YJ),G0}else throw Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(M,w=null,g=0){let f=Math.pow(2,-g),b=Math.floor(M.image.width*f),G0=Math.floor(M.image.height*f),L0=w!==null?w.x:0,U0=w!==null?w.y:0;y0.setTexture2D(M,0),S.copyTexSubImage2D(S.TEXTURE_2D,g,0,0,L0,U0,b,G0),E0.unbindTexture()},this.copyTextureToTexture=function(M,w,g=null,f=null,b=0,G0=0){let L0,U0,O0,z0,x0,u0,V0,c0,FJ,YJ=M.isCompressedTexture?M.mipmaps[G0]:M.image;if(g!==null)L0=g.max.x-g.min.x,U0=g.max.y-g.min.y,O0=g.isBox3?g.max.z-g.min.z:1,z0=g.min.x,x0=g.min.y,u0=g.isBox3?g.min.z:0;else{let o0=Math.pow(2,-b);if(L0=Math.floor(YJ.width*o0),U0=Math.floor(YJ.height*o0),M.isDataArrayTexture)O0=YJ.depth;else if(M.isData3DTexture)O0=Math.floor(YJ.depth*o0);else O0=1;z0=0,x0=0,u0=0}if(f!==null)V0=f.x,c0=f.y,FJ=f.z;else V0=0,c0=0,FJ=0;let KJ=W0.convert(w.format),IJ=W0.convert(w.type),B0;if(w.isData3DTexture)y0.setTexture3D(w,0),B0=S.TEXTURE_3D;else if(w.isDataArrayTexture||w.isCompressedArrayTexture)y0.setTexture2DArray(w,0),B0=S.TEXTURE_2D_ARRAY;else y0.setTexture2D(w,0),B0=S.TEXTURE_2D;E0.activeTexture(S.TEXTURE0),E0.pixelStorei(S.UNPACK_FLIP_Y_WEBGL,w.flipY),E0.pixelStorei(S.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),E0.pixelStorei(S.UNPACK_ALIGNMENT,w.unpackAlignment);let jJ=E0.getParameter(S.UNPACK_ROW_LENGTH),e0=E0.getParameter(S.UNPACK_IMAGE_HEIGHT),S9=E0.getParameter(S.UNPACK_SKIP_PIXELS),AJ=E0.getParameter(S.UNPACK_SKIP_ROWS),u8=E0.getParameter(S.UNPACK_SKIP_IMAGES);E0.pixelStorei(S.UNPACK_ROW_LENGTH,YJ.width),E0.pixelStorei(S.UNPACK_IMAGE_HEIGHT,YJ.height),E0.pixelStorei(S.UNPACK_SKIP_PIXELS,z0),E0.pixelStorei(S.UNPACK_SKIP_ROWS,x0),E0.pixelStorei(S.UNPACK_SKIP_IMAGES,u0);let R9=M.isDataArrayTexture||M.isData3DTexture,j9=w.isDataArrayTexture||w.isData3DTexture;if(M.isDepthTexture){let o0=T0.get(M),BJ=T0.get(w),cJ=T0.get(o0.__renderTarget),NJ=T0.get(BJ.__renderTarget);E0.bindFramebuffer(S.READ_FRAMEBUFFER,cJ.__webglFramebuffer),E0.bindFramebuffer(S.DRAW_FRAMEBUFFER,NJ.__webglFramebuffer);for(let LJ=0;LJ<O0;LJ++){if(R9)S.framebufferTextureLayer(S.READ_FRAMEBUFFER,S.COLOR_ATTACHMENT0,T0.get(M).__webglTexture,b,u0+LJ),S.framebufferTextureLayer(S.DRAW_FRAMEBUFFER,S.COLOR_ATTACHMENT0,T0.get(w).__webglTexture,G0,FJ+LJ);S.blitFramebuffer(z0,x0,z0+L0,x0+U0,V0,c0,V0+L0,c0+U0,S.DEPTH_BUFFER_BIT,S.NEAREST)}E0.bindFramebuffer(S.READ_FRAMEBUFFER,null),E0.bindFramebuffer(S.DRAW_FRAMEBUFFER,null)}else if(b!==0||M.isRenderTargetTexture||T0.has(M)){let o0=T0.get(M),BJ=T0.get(w);E0.bindFramebuffer(S.READ_FRAMEBUFFER,t),E0.bindFramebuffer(S.DRAW_FRAMEBUFFER,P);for(let cJ=0;cJ<O0;cJ++){if(R9)S.framebufferTextureLayer(S.READ_FRAMEBUFFER,S.COLOR_ATTACHMENT0,o0.__webglTexture,b,u0+cJ);else S.framebufferTexture2D(S.READ_FRAMEBUFFER,S.COLOR_ATTACHMENT0,S.TEXTURE_2D,o0.__webglTexture,b);if(j9)S.framebufferTextureLayer(S.DRAW_FRAMEBUFFER,S.COLOR_ATTACHMENT0,BJ.__webglTexture,G0,FJ+cJ);else S.framebufferTexture2D(S.DRAW_FRAMEBUFFER,S.COLOR_ATTACHMENT0,S.TEXTURE_2D,BJ.__webglTexture,G0);if(b!==0)S.blitFramebuffer(z0,x0,z0+L0,x0+U0,V0,c0,V0+L0,c0+U0,S.COLOR_BUFFER_BIT,S.NEAREST);else if(j9)S.copyTexSubImage3D(B0,G0,V0,c0,FJ+cJ,z0,x0,L0,U0);else S.copyTexSubImage2D(B0,G0,V0,c0,z0,x0,L0,U0)}E0.bindFramebuffer(S.READ_FRAMEBUFFER,null),E0.bindFramebuffer(S.DRAW_FRAMEBUFFER,null)}else if(j9)if(M.isDataTexture||M.isData3DTexture)S.texSubImage3D(B0,G0,V0,c0,FJ,L0,U0,O0,KJ,IJ,YJ.data);else if(w.isCompressedArrayTexture)S.compressedTexSubImage3D(B0,G0,V0,c0,FJ,L0,U0,O0,KJ,YJ.data);else S.texSubImage3D(B0,G0,V0,c0,FJ,L0,U0,O0,KJ,IJ,YJ);else if(M.isDataTexture)S.texSubImage2D(S.TEXTURE_2D,G0,V0,c0,L0,U0,KJ,IJ,YJ.data);else if(M.isCompressedTexture)S.compressedTexSubImage2D(S.TEXTURE_2D,G0,V0,c0,YJ.width,YJ.height,KJ,YJ.data);else S.texSubImage2D(S.TEXTURE_2D,G0,V0,c0,L0,U0,KJ,IJ,YJ);if(E0.pixelStorei(S.UNPACK_ROW_LENGTH,jJ),E0.pixelStorei(S.UNPACK_IMAGE_HEIGHT,e0),E0.pixelStorei(S.UNPACK_SKIP_PIXELS,S9),E0.pixelStorei(S.UNPACK_SKIP_ROWS,AJ),E0.pixelStorei(S.UNPACK_SKIP_IMAGES,u8),G0===0&&w.generateMipmaps===!0&&w.mipmapsAutoUpdate===!0)S.generateMipmap(B0);E0.unbindTexture()},this.initRenderTarget=function(M){if(T0.get(M).__webglFramebuffer===void 0)y0.setupRenderTarget(M)},this.initTexture=function(M){if(M.isCubeTexture)y0.setTextureCube(M,0);else if(M.isData3DTexture)y0.setTexture3D(M,0);else if(M.isDataArrayTexture||M.isCompressedArrayTexture)y0.setTexture2DArray(M,0);else y0.setTexture2D(M,0);E0.unbindTexture()},this.resetState=function(){n=0,o=0,h=null,E0.reset(),Y0.reset()},typeof __THREE_DEVTOOLS__<"u")__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return LQ}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(J){this._outputColorSpace=J;let Q=this.getContext();Q.drawingBufferColorSpace=n0._getDrawingBufferColorSpace(J),Q.unpackColorSpace=n0._getUnpackColorSpace()}}function wZ(J){return J*J*(3-2*J)}function TZ(J,Q){let $=J.parentElement;if(!$)return()=>{};let W=Q.dark?"#2ab3d6":"#079fc2",Z=Q.dark?"#1cab8d":"#00866d",K=new rQ({canvas:J,alpha:!0,antialias:!0,powerPreference:"low-power"});K.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));let H=new T7,Y=new yJ(50,1,0.1,200);Y.position.z=13.5;let X=window.innerWidth<640,U=X?64:110,q=Math.PI*(3-Math.sqrt(5)),N=new Float32Array(U*3),G=4.6;for(let J0=0;J0<U;J0++){let C0=1-J0/(U-1)*2,j0=Math.sqrt(Math.max(0,1-C0*C0)),h0=q*J0,i0=0.82+Math.random()*0.36;N[J0*3]=Math.cos(h0)*j0*G*i0,N[J0*3+1]=C0*G*i0,N[J0*3+2]=Math.sin(h0)*j0*G*i0}let D=new Float32Array(U*3),k=4.1,B=1.25;for(let J0=0;J0<U;J0++){let C0=J0/U*Math.PI*2,j0=q*J0,h0=Math.cos(C0)*k,i0=Math.sin(C0)*k;D[J0*3]=h0+Math.cos(C0)*Math.cos(j0)*B,D[J0*3+1]=Math.sin(j0)*B,D[J0*3+2]=i0+Math.sin(C0)*Math.cos(j0)*B}let E=new Float32Array(U*3),F=X?8:11,I=1.45;for(let J0=0;J0<U;J0++){let C0=J0%F-(F-1)/2,j0=Math.floor(J0/F)-Math.ceil(U/F-1)/2;E[J0*3]=C0*I,E[J0*3+1]=Math.sin(C0*0.7+j0*0.9)*0.55,E[J0*3+2]=j0*I}let A=new Float32Array(U*3),z=3.1;for(let J0=0;J0<U;J0++){let C0=J0%2,j0=J0/U*9-4.5,h0=j0*0.85+C0*Math.PI;A[J0*3]=Math.cos(h0)*z+(C0===0?0.35:-0.35),A[J0*3+1]=j0,A[J0*3+2]=Math.sin(h0)*z}let _=new Float32Array(U*3);for(let J0=0;J0<U;J0++){let C0=1-J0/(U-1)*2,j0=Math.sqrt(Math.max(0,1-C0*C0)),h0=q*J0,i0=8+J0*37%41/41*6;_[J0*3]=Math.cos(h0)*j0*i0,_[J0*3+1]=C0*i0,_[J0*3+2]=Math.sin(h0)*j0*i0*0.7-3}let T=[N,D,E,A,_],O=[0,0.18,0.4,0.62,0.82,1.01],L=new Float32Array(U*3),y=new Float32Array(U*3),l=new Float32Array(U);for(let J0=0;J0<U;J0++)l[J0]=Math.random()*Math.PI*2;let j=new d0(W),p=new d0(Z);for(let J0=0;J0<U;J0++){let C0=Math.random()<0.68?j:p;y[J0*3]=C0.r,y[J0*3+1]=C0.g,y[J0*3+2]=C0.b}L.set(N);let t=new gJ;t.setAttribute("position",new bJ(L,3)),t.setAttribute("color",new bJ(y,3));let P=new D8({size:X?0.22:0.185,vertexColors:!0,transparent:!0,opacity:1,sizeAttenuation:!0,depthWrite:!1}),n=new h8(t,P);H.add(n);let o=new D8({size:X?0.62:0.52,vertexColors:!0,transparent:!0,opacity:Q.dark?0.3:0.22,sizeAttenuation:!0,depthWrite:!1}),h=new h8(t,o);H.add(h);let Z0=[],d=2.35,a=new Map;for(let J0=0;J0<U;J0++){let C0=0;for(let j0=J0+1;j0<U&&C0<3;j0++){if((a.get(j0)??0)>=3)continue;let h0=N[J0*3]-N[j0*3],i0=N[J0*3+1]-N[j0*3+1],S=N[J0*3+2]-N[j0*3+2];if(h0*h0+i0*i0+S*S<d*d)Z0.push(J0,j0),a.set(j0,(a.get(j0)??0)+1),C0++}}let Q0=new gJ,M0=new Float32Array(Z0.length*2*3);Q0.setAttribute("position",new bJ(M0,3));let i=new f8({color:new d0(Z),transparent:!0,opacity:Q.dark?0.46:0.36,depthWrite:!1}),$0=new v7(Q0,i);H.add($0);let k0=()=>{for(let J0=0;J0<Z0.length;J0+=2){let C0=Z0[J0]*3,j0=Z0[J0+1]*3,h0=J0/2*6;M0[h0]=L[C0],M0[h0+1]=L[C0+1],M0[h0+2]=L[C0+2],M0[h0+3]=L[j0],M0[h0+4]=L[j0+1],M0[h0+5]=L[j0+2]}Q0.getAttribute("position").needsUpdate=!0},A0={x:0,y:0},P0=(J0)=>{A0.x=(J0.clientX/window.innerWidth-0.5)*2,A0.y=(J0.clientY/window.innerHeight-0.5)*2};if(Q.motion)window.addEventListener("mousemove",P0,{passive:!0});let R0={x:0,y:0,z:0,t:-10},a0=(J0)=>{let C0=J0.clientX/window.innerWidth*2-1,j0=-(J0.clientY/window.innerHeight)*2+1,h0=Math.tan(Y.fov*Math.PI/360)*Y.position.z,i0=h0*Y.aspect;R0.x=C0*i0,R0.y=j0*h0,R0.z=0,R0.t=XJ.getElapsedTime()};if(Q.motion)window.addEventListener("pointerdown",a0,{passive:!0});let g0=()=>{let{clientWidth:J0,clientHeight:C0}=$;if(!J0||!C0)return;if(K.setSize(J0,C0,!1),Y.aspect=J0/C0,Y.updateProjectionMatrix(),!Q.motion)K.render(H,Y)};g0();let f0=new ResizeObserver(g0);f0.observe($);let $J=!document.hidden,l0=()=>{$J=!document.hidden};document.addEventListener("visibilitychange",l0);let XJ=new p7,GJ=0,ZJ=new Float32Array(3);if(!Q.motion)return k0(),Y.lookAt(0,0,0),K.render(H,Y),()=>{f0.disconnect(),document.removeEventListener("visibilitychange",l0),t.dispose(),Q0.dispose(),n.material.dispose(),o.dispose(),$0.material.dispose(),K.dispose()};let zJ=()=>{if(GJ=requestAnimationFrame(zJ),!$J)return;let J0=XJ.getElapsedTime(),C0=document.documentElement,j0=Math.max(1,C0.scrollHeight-window.innerHeight),h0=Math.min(1,Math.max(0,window.scrollY/j0)),i0=0;for(let v=0;v<O.length-1;v++){if(h0>=O[v]&&h0<O[v+1]){i0=v;break}i0=O.length-2}let S=T[i0],SJ=T[Math.min(i0+1,T.length-1)],r0=O[i0],qJ=O[i0+1],E0=(h0-r0)/(qJ-r0),t0=wZ(Math.min(1,Math.max(0,(E0-0.55)/0.45))),T0=J0-R0.t,y0=Math.max(0,1-T0/1.6),OJ=T0*5.2;for(let v=0;v<U;v++){let e=v*3,r=Math.sin(J0*0.9+l[v])*0.12;if(ZJ[0]=S[e]+(SJ[e]-S[e])*t0,ZJ[1]=S[e+1]+(SJ[e+1]-S[e+1])*t0+r,ZJ[2]=S[e+2]+(SJ[e+2]-S[e+2])*t0,y0>0){let K0=ZJ[0]-R0.x,X0=ZJ[1]-R0.y,m=ZJ[2]-R0.z,c=Math.sqrt(K0*K0+X0*X0+m*m)||0.001;if(Math.abs(c-OJ)<1.1){let H0=y0*0.5*(1.1-Math.abs(c-OJ));ZJ[0]+=K0/c*H0,ZJ[1]+=X0/c*H0,ZJ[2]+=m/c*H0}}L[e]=ZJ[0],L[e+1]=ZJ[1],L[e+2]=ZJ[2]}t.getAttribute("position").needsUpdate=!0,k0();let V=n.rotation;V.y=J0*0.055+A0.x*0.16,V.x=Math.sin(J0*0.11)*0.07+A0.y*0.1,$0.rotation.copy(V),h.rotation.copy(V),Y.position.z=13.5+t0*1.6+h0*1.2,Y.lookAt(0,0,0);let R=h0>0.88?1-wZ((h0-0.88)/0.12):1;n.material.opacity=1*R,o.opacity=(Q.dark?0.3:0.22)*R,i.opacity=(Q.dark?0.46:0.36)*R,K.render(H,Y)};return zJ(),()=>{cancelAnimationFrame(GJ),f0.disconnect(),window.removeEventListener("mousemove",P0),window.removeEventListener("pointerdown",a0),document.removeEventListener("visibilitychange",l0),t.dispose(),Q0.dispose(),n.material.dispose(),o.dispose(),$0.material.dispose(),K.dispose()}}Object.assign(globalThis,{HeroNetLib:{mountHeroNet:TZ}});})();
