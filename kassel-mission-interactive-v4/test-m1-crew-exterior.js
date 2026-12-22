'use strict';
const assert=require('node:assert/strict');
const THREE=require('../tmp/three-r128.js');
const {attach}=require('./crew-exterior.js');
const plane=new THREE.Group();
const shared=new THREE.MeshStandardMaterial();
const mesh=new THREE.Mesh(new THREE.BoxGeometry(6,2,10),shared);
plane.add(mesh);
const view=attach(THREE,plane);
assert.notEqual(mesh.material,shared);
assert.equal(shared.clippingPlanes,null);
assert(mesh.material.clipIntersection);
const planes=mesh.material.clippingPlanes;
function hidden(x,y,z){
 const point=plane.localToWorld(new THREE.Vector3(x,y,z));
 return planes.every(clip=>clip.distanceToPoint(point)<0);
}
for(const pose of [[0,0,0],[12,-5,28]]){
 plane.position.fromArray(pose);plane.rotation.set(.23,.7,-.4);
 plane.scale.set(.1,.13,.16);view.update();
 assert(hidden(0,0,0));
 assert(!hidden(0,0,4));
 assert(!hidden(0,0,-4));
}
view.dispose();assert.equal(mesh.material,shared);
// Battle damage swaps in the ship's own skin material while a crew view is open.
{
 const again=attach(THREE,plane),damaged=mesh.material.clone();
 mesh.material=damaged;
 plane.position.set(400,-60,90);plane.rotation.set(-.3,2,.5);again.update();
 const clips=damaged.clippingPlanes,at=(x,y,z)=>plane.localToWorld(new THREE.Vector3(x,y,z));
 assert(clips.every(c=>c.distanceToPoint(at(0,0,0))<0),'damaged fuselage must stay out of the cabin');
 assert(clips.some(c=>c.distanceToPoint(at(0,0,4))>=0));
 again.dispose();
 assert.equal(mesh.material,damaged,'leaving the seat must keep the damage');
 assert(!damaged.clippingPlanes||!damaged.clippingPlanes.length);
}
console.log('PASS crew exterior: fuselage mask follows aircraft pose, retains both wings, and restores shared materials');
