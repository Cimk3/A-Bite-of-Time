// Optional client-side UI for both 1.2.2 editions. No replacement BP or world data.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {zip} from './zip.mjs';
import assert from 'node:assert/strict';

const manifest={
 format_version:2,
 header:{
  name:'方寸街区 · 大稿纸 1.2 · Lite',
  description:'1.2.2 Lite | 置于资源包顶部 | 回车换行，按钮保存',
  uuid:'754adb2c-1961-4575-9237-9661b512a643',version:[1,2,0],min_engine_version:[1,26,20]
 },
 modules:[{type:'resources',uuid:'80181b27-e21a-4b96-bbeb-9178089bb7be',version:[1,2,0]}]
};
const title='编辑正文';
// The form controller can decorate the title and report its length after creation.
// Keep the editor decision independent of collection initialization.
const ordinary="((#title_text - '"+title+"') = #title_text)";
function visible(expr){
 return [{binding_name:'#title_text'},
  {binding_type:'view',source_property_name:expr,target_property_name:'#visible'}];
}
const full=['100%','100%'];
const ui={
 namespace:'server_form',
 main_screen_content:{
  size:full,
  modifications:[
   {array_name:'controls',operation:'remove',control_name:'server_form_factory'},
   {array_name:'controls',operation:'insert_front',value:[{
    server_form_factory:{type:'panel',size:full,factory:{
     name:'server_form_factory',control_ids:{long_form:'@server_form.long_form',custom_form:'@server_form.fc_modal'}
    }}
   }]}
  ]
 },
 fc_modal:{type:'panel',size:full,controls:[
  {regular:{type:'panel',size:full,bindings:visible(ordinary),controls:[{'custom_form@server_form.custom_form':{}}]}},
  {writing:{type:'panel',size:full,bindings:visible('(not '+ordinary+')'),controls:[{'desk@server_form.fc_desk':{}}]}}
 ]},
 'fc_desk@common_dialogs.main_panel_no_buttons':{
  size:['100% - 10px','100% - 10px'],layer:2,
  $title_panel:'common_dialogs.standard_title_label',$title_size:['100% - 24px',10],
  $title_max_size:['100% - 24px',10],$text_name:'#title_text',$title_text_binding_type:'none',
  $child_control:'server_form.fc_page'
 },
 fc_page:{type:'panel',size:full,controls:[
  // textEdit always supplies a single textField. Do not let a second "buttons"
  // factory or a computed collection length decide if the edit box exists.
  {manuscript:{
   type:'collection_panel',collection_name:'custom_form',
   size:['100% - 4px','100% - 30px'],anchor_from:'top_middle',anchor_to:'top_middle',
   layer:4,controls:[{
    'custom_input@common.multiline_text_edit_box':{
     collection_index:0,size:full,layer:1,enabled:true,focus_enabled:true,
     enabled_newline:true,max_length:10000,
     $text_box_name:'custom_input',$text_edit_box_grid_collection_name:'custom_form',
     // Like settings_common.option_text_edit_control with no enabled predicate.
     $text_box_enabled_binding_name:'#not_data_bound',$text_edit_box_enabled_binding_type:'none',
     $text_edit_box_content_binding_type:'collection',$text_edit_box_content_binding_name:'#custom_input_text',
     $place_holder_text:'点击这里输入正文',$text_edit_box_placeholder_content_binding_type:'none',
     $text_edit_box_label_anchor_point:'top_left',$text_alignment:'left',$text_offset:[2,2],
     $text_edit_clipping_panel_size:['100% - 4px','100% - 4px']
    }
   }]
  }},
  {hint:{type:'label',text:'大稿纸 1.2 · 回车换行',localize:false,color:[1,1,1],shadow:true,
   anchor_from:'bottom_left',anchor_to:'bottom_left',offset:[5,-8],layer:3}},
  {'save@common_buttons.light_text_button':{
   anchor_from:'bottom_right',anchor_to:'bottom_right',size:[94,26],offset:[-1,0],
   $pressed_button_name:'button.submit_custom_form',$button_text:'#submit_text',
   $button_text_binding_type:'global',bindings:[{binding_name:'#submit_button_visible',binding_name_override:'#visible'}]
  }}
 ]}
};
const source=readFileSync('src/manuscripts.ts','utf8');
assert.ok(source.includes("new ModalFormData().title('"+title+"').textField("));
assert.ok(source.includes(".submitButton('保存草稿')"));
const entries=pack=>[
 ['manifest.json',pack],
 ['ui/server_form.json',ui]
].map(([name,data])=>[name,JSON.stringify(data,null,2)+'\n']);
mkdirSync('dist',{recursive:true});
// Upgrade 1.1 in place, retaining independent PBR and Lite identifiers.
const vibrant=structuredClone(manifest);
vibrant.header.name='方寸街区 · 大稿纸 1.2 · 灵动视效';
vibrant.header.uuid='932306ad-107e-432f-84dc-636bca20b96e';
vibrant.modules[0].uuid='5d75d03e-6540-4a9b-a08d-58938ef7291e';
vibrant.header.description='方寸街区 1.2.2 标准版 | 关闭旧编辑器 | 置于资源包顶部';
vibrant.capabilities=['pbr'];
for(const [variant,pack] of [['PBR',vibrant],['Lite',manifest]]){
 writeFileSync('dist/FangcunDistrict-WritingDesk-1.2.0-'+variant+'.mcpack',zip(entries(pack)));
}
