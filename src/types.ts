export type Action='execute'|'rules'|'hold'|'reject'|'ignore';
export type Proposal={
 id:string;key:string;code:string;type:string;severity:'high'|'medium'|'low';status:'new'|'reproposed'|'rejected'|'ignored';default_action:Action;
 purpose:string;title:string;reason:string;after:string;
 excerpts:{path:string;before:string;after:string}[];
 targets:{path:string;sha256:string}[];
 recurrence:null|{executed_in:string[];recurred_in:string[];count:number};
 cause:null|{summary:string;origin:string;confidence:string;evidence:string[];program_fix:string|null;rule_location:{file:string;heading:string;text:string}[];rule_issue:string|null};
 rule_change:null|{file:string;heading:string;kind:string;before:string;after:string;sha256:string;manual:boolean}[];
};
export type SizeValue={bytes:number;env_bytes:number};
export type SizeItem=SizeValue&{name:string};
export type OutputSize=SizeValue&{type:string;unreadable:number;items:SizeItem[]};
export type OutputSizes={measured_at:string;types:OutputSize[]};
export type ResultStatus='done'|'skipped'|'failed';
export type ResultEntry={id:string;result:ResultStatus;detail?:string;rule_result?:ResultStatus|null;rule_detail?:string|null};
export type ExecutionResult={report_id:string;executed_at:string;results:ResultEntry[]};
export type ChoiceRevision={at:number;choices:Record<string,Action>};
export type ChartSettings={includeEnvironment:boolean;logarithmic:boolean};
export type HistoryPoint={report_id:string;date:string;total_notes:number;total_violations:number;output_sizes?:Record<string,SizeValue>|null;per_purpose:Record<string,{notes_count:number;violations:number}|undefined>};
export type Report={
 schema_version:number;report_id:string;generated_at:string;knowledge_commit:string;remote_control_url:string|null;
 thresholds:{notes_count:number;agents_chars:number;note_chars:number;decisions_chars:number};
 skipped_purposes:{path:string;reason:string}[];
 metrics:{
 output_sizes?:OutputSizes|null;
 purposes:{path:string;category:string;notes_count:number;agents_chars:number;decisions_chars:number;violations:number;oversized_notes:{file:string;chars:number}[]}[];
 other_agents:{path:string;chars:number}[];violations_by_type:Record<string,number>;
 output_folders:{path:string;files:number;bytes:number;duplicate_files:number;oldest:string;newest:string;writer:string|null;proposed:boolean}[];
 recurring:{scope:string;code:string;executed_in:string[];recurred_in:string[];count:number;proposed:boolean}[]
 };
 proposals:Proposal[];
 last_execution:null|{report_id:string;executed_at:string;results:{id:string;title?:string;result:string;detail:string;rule_result?:string;rule_detail?:string}[]};
};
export type Settings={token:string;owner:string;repo:string;branch:string;claudeUrl:string;chart?:ChartSettings};
export type Draft={id:string;choices:Record<string,Action>;notes:Record<string,string>;general:string;reviewed?:Record<string,boolean>;openGroups?:Record<string,boolean>;choiceHistory?:ChoiceRevision[]};
export type Snapshot={id:string;report:Report;history:HistoryPoint[];fetchedAt:string;source:string;sample:boolean;execution?:ExecutionResult|null};