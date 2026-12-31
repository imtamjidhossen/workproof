// Current evidence must always match BOTH the immutable workflow version
// and scenario; a historical passing execution cannot describe a new version.
export function selectEvidence(detail,scenario){
 if(!detail)return {current:null,previous:null,regression:null,previousRegression:null};
 const v=detail.workflow.current_version;
 const runs=detail.executions.filter(x=>x.scenario===scenario);
 const regressions=detail.regressions.filter(x=>x.scenario===scenario);
 return {
  current:runs.find(x=>x.version===v)??null,
  previous:runs.find(x=>x.version<v)??null,
  regression:regressions.find(x=>x.target===v)??null,
  previousRegression:regressions.find(x=>x.target<v)??null
 };
}
export function selectedRegression(detail,scenario,baseline){
 return detail?.regressions.find(x=>x.scenario===scenario&&x.target===detail.workflow.current_version&&x.baseline===baseline)??null;
}
