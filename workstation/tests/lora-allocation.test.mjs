import assert from 'node:assert/strict';
import { apiGraph } from '../packages/core/src/comic/comfy.ts';

const lib = {
  model: {checkpoint:'base.safetensors',clip_name:'clip.safetensors',clip_type:'pixeldit',vae:'vae.safetensors'},
  sampling: {steps:20,cfg:5,sampler_name:'euler',scheduler:'simple',denoise:1},
  canvas: {width:512,height:512}, character:{},style:{},negative:{},
};
let passed=0;
for (const count of [0,10,11,14]) {
  for (const mode of ['t2i','img2img','inpaint']) {
    for (const profile of ['full','model-only','mixed']) {
      const loras=Array.from({length:count},(_,i)=>({
        name:`voice-${i}.safetensors`,strength_model:0.7,
        strength_clip:profile==='model-only' || (profile==='mixed' && i%2===0) ? 0 : 0.6,
      }));
      const graph=apiGraph(lib,'positive','negative',42,{mode,inputImage:'reference.png',maskImage:'mask.png',loras});
      const dynamic=Object.entries(graph).filter(([,node])=>node.class_type.startsWith('LoraLoader'));
      assert.equal(dynamic.length,count,`${mode}/${count}: LoRA nodes must not be overwritten`);
      const byName=new Map(dynamic.map(([id,node])=>[node.inputs.lora_name,[id,node]]));
      let model=['53',0],clip=['45',0];
      for (const lora of loras) {
        const entry=byName.get(lora.name);
        assert.ok(entry,`missing ${lora.name}`);
        const [id,node]=entry;
        assert.deepEqual(node.inputs.model,model);
        assert.equal(node.inputs.strength_model,lora.strength_model);
        if(lora.strength_clip===0) {
          assert.equal(node.class_type,'LoraLoaderModelOnly');
          assert.equal(node.inputs.clip,undefined);
        } else {
          assert.equal(node.class_type,'LoraLoader');
          assert.deepEqual(node.inputs.clip,clip);
          assert.equal(node.inputs.strength_clip,lora.strength_clip);
          clip=[id,1];
        }
        model=[id,0];
      }
      assert.deepEqual(graph['19'].inputs.model,model);
      assert.deepEqual(graph['11'].inputs.clip,clip);
      assert.deepEqual(graph['12'].inputs.clip,clip);
      assert.equal(graph['53'].class_type,'CheckpointLoaderSimple');
      assert.equal(graph['45'].class_type,'CLIPLoader');
      assert.equal(graph['15'].class_type,'VAELoader');
      assert.deepEqual(graph['8'].inputs.samples,['19',0]);
      assert.deepEqual(graph['9'].inputs.images,['8',0]);
      if(mode==='t2i') {
        assert.equal(graph['28'].class_type,'EmptyLatentImage');
        assert.deepEqual(graph['19'].inputs.latent_image,['28',0]);
      } else {
        assert.equal(graph['70'].class_type,'LoadImage');
        assert.equal(graph['70'].inputs.image,'reference.png');
        assert.equal(graph['71'].class_type,'VAEEncode');
        assert.deepEqual(graph['71'].inputs.pixels,['70',0]);
        assert.deepEqual(graph['19'].inputs.latent_image,[mode==='inpaint'?'73':'71',0]);
      }
      if(mode==='inpaint') {
        assert.equal(graph['72'].class_type,'LoadImageMask');
        assert.equal(graph['72'].inputs.image,'mask.png');
        assert.equal(graph['73'].class_type,'SetLatentNoiseMask');
        assert.deepEqual(graph['73'].inputs.samples,['71',0]);
        assert.deepEqual(graph['73'].inputs.mask,['72',0]);
      }
      const visited=new Set(),visiting=new Set();
      function visit(id) {
        assert.ok(graph[id],`dangling reference ${id}`);
        assert.equal(visiting.has(id),false,`cycle at ${id}`);
        if(visited.has(id))return;
        visiting.add(id);
        for(const value of Object.values(graph[id].inputs)) {
          if(Array.isArray(value) && typeof value[0]==='string' && typeof value[1]==='number')visit(value[0]);
        }
        visiting.delete(id);visited.add(id);
      }
      for(const id of Object.keys(graph))visit(id);
      passed++;
    }
  }
  console.log(`LoRA ${count}: 9 graphs passed (t2i/img2img/inpaint x full/model-only/mixed); chains intact, no missing nodes or cycles`);
}
console.log(`LoRA allocation: ${passed} passed, 0 failed`);
