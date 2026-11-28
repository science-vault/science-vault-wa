/* Shared by Practice Studio and the assessment builder. Add new imported banks here. */
(function(root){
 const indices=['practice-studio-physics-index.json','practice-studio-physics-year11-index.json','practice-studio-human-biology-index.json','practice-studio-human-biology-year11-index.json','practice-studio-chemistry-year11-index.json','practice-studio-methods-year11-index.json','practice-studio-methods-year12-index.json','practice-studio-mathematics-lower-index.json','practice-studio-mathematics-data-index.json','practice-studio-mathematics-geometry-index.json','practice-studio-mathematics-measurement-index.json','practice-studio-mathematics-number-index.json','practice-studio-mathematics-probability-index.json','practice-studio-mathematics-algebra-910-index.json','practice-studio-mathematics-data-910-index.json','practice-studio-mathematics-geometry-2016-index.json','practice-studio-chemistry-year12-index.json','practice-studio-physics-projectile-index.json','practice-studio-physics-relativity-index.json','practice-studio-science-year10-index.json','practice-studio-science-biology-year7-index.json','practice-studio-science-biology-year8-index.json','practice-studio-science-biology-year9-index.json','practice-studio-science-biology-year10-index.json','practice-studio-science-chemistry-year7-index.json','practice-studio-science-chemistry-year8-index.json','practice-studio-science-chemistry-year9-index.json','practice-studio-science-chemistry-year10-index.json','practice-studio-science-earth-space-year7-index.json','practice-studio-science-earth-space-year8-index.json','practice-studio-science-earth-space-year9-index.json','practice-studio-science-earth-space-year10-index.json','practice-studio-science-physical-sciences-year7-index.json','practice-studio-science-physical-sciences-year8-index.json','practice-studio-science-physical-sciences-year9-index.json','practice-studio-science-physical-sciences-year10-index.json','practice-studio-accounting-year11-index.json'];
 const types={'Accounting and Finance':['Multiple choice','Short answer','Extended answer'],Science:['Multiple choice','Short answer','Calculations','Multi-step','Extended response','Comprehension','Labelling','Fill in the blanks','Data / source analysis'],Mathematics:['Calculator-free','Calculator-assumed'],Physics:['Short answer','Calculations','Comprehension'],'Human Biology':['Multiple choice','Short answer','Extended answer'],Chemistry:['Multiple choice','Short answer','Extended answer'],'Mathematics Methods':['Calculator-free','Calculator-assumed']};
 function normalise(meta){
  if(meta.subject!=='Physics')return meta;
  const section=meta.sourceSection||meta.section||'';
  const category=/comprehension|extended response|section (?:three|3)/i.test(section)?'Comprehension':/problem solving|calculation|section (?:two|2)/i.test(section)?'Calculations':'Short answer';
  return {...meta,sourceSection:section,responseTypes:meta.responseTypes||meta.types,types:[category]};
 }
 const importDates=Object.fromEntries(['basic-algebra','further-algebra','equations-formulae','linear-relations'].map(slug=>['practice-studio-mathematics-'+slug+'.json','2026-10-30T11:53:15Z']));
 root.PracticeStudioCatalog={indices,types,normalise,importDates};
})(typeof window==='undefined'?globalThis:window);





