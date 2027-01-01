export type PlanExercise = {id:string;name:string;group:string;sets:number;reps:string;load:number|null;rest:number;note:string;timed:boolean};
export type Workout = {id:string;name:string;exercises:PlanExercise[]};
export type SetLog = {load:string;reps:string;/** Distância digitada, em aparelhos de cardio. */km?:string;done:boolean};
export type EntryLog = {exerciseId:string;name:string;group:string;timed:boolean;/** O campo de tempo está em minutos. */minutes?:boolean;sets:SetLog[]};
export type ActiveSession = {id:string;workoutId:string;letter:string;workoutName:string;startedAt:number;entries:EntryLog[]};
export type DoneSet = {load:number;reps:number;km?:number};
/** Atividade fora da ficha. kind e level são de KINDS, em activities.js. */
export type Activity = {id:string;kind:string;name?:string;at:number;seconds:number;km:number|null;level:number;note:string};
export type DoneEntry = {name:string;group:string;timed:boolean;sets:DoneSet[]};
export type Session = {id:string;workoutId:string;letter:string;workoutName:string;startedAt:number;finishedAt:number;entries:DoneEntry[]};
export type MetricKey = 'weight'|'fat'|'chest'|'waist'|'abdomen'|'hips'|'arm'|'thigh'|'calf';
export type Measure = {id:string;at:number;values:Partial<Record<MetricKey,number>>};
export type Student = {id:string;coachRef:string|null;name:string;goal:string;height:number|null;notes:string;createdAt:number;workouts:Workout[];measures:Measure[];sessions:Session[];activities?:Activity[];/** Total por dia, chave AAAA-MM-DD. */steps?:Record<string,number>;/** Autorização para guardar medidas do corpo. */consent?:import('./consent').Consent};
export type PlanPayload = {kind:'plan';ref:string;name:string;goal:string;height:number|null;workouts:Workout[];measures:Measure[]};
export type ProgressPayload = {kind:'progress';ref:string|null;name:string;measures:Measure[];sessions:Session[];activities:Activity[]};
export type LoadPoint = {at:number;value:number};
export const METRICS:{key:MetricKey;label:string;unit:string}[];
export const LIBRARY:{group:string;names:string[]}[];
export const TIMED:string[];
export const MAX_WORKOUTS:number;
export const MAX_EXERCISES:number;
export function newId():string;
export function letterOf(index:number):string;
export function parseNumber(text:string,max?:number):number|null;
export function formatNumber(value:number):string;
export function emptyStudent(name:string,now?:number):Student;
export function newExercise(name:string,group:string):PlanExercise;
export function templateAB():Workout[];
export function nextWorkoutIndex(student:Pick<Student,'workouts'|'sessions'>):number;
export function lastEntry(sessions:Session[],name:string):{at:number;entry:DoneEntry}|null;
export function startSession(student:Student,index:number,now?:number):ActiveSession;
export function finishSession(active:ActiveSession,now?:number):Session;
export function newRecords(session:Session,history:Session[]):{name:string;load:number;previous:number}[];
export function volume(session:Session):number;
export function countSets(session:Session):number;
export function loadHistory(sessions:Session[],name:string):LoadPoint[];
export function trainedExercises(sessions:Session[]):string[];
export function weekStart(at:number):number;
export function weekDays(sessions:Session[],now?:number):{at:number;letters:string[]}[];
export function weeklyCounts(sessions:Session[],weeks:number,now?:number):{at:number;count:number}[];
export function metricHistory(measures:Measure[],key:MetricKey):LoadPoint[];
export function bmi(weight:number,heightCm:number):number;
export function encodePlan(student:Student):string;
export function encodeProgress(student:Student):string;
export function decodeCode(text:string):PlanPayload|ProgressPayload;
export function applyPlan(student:Student,plan:PlanPayload):Student;
export function applyProgress(student:Student,progress:ProgressPayload):{student:Student;added:number};
export type ShapeColor = 'body'|'far'|'gear'|'metal'|'muscle'|'gap';
export type Shape =
  |{kind:'line';pts:[number,number][];w:number;c:ShapeColor}
  |{kind:'shape';pts:[number,number][];w:number;c:ShapeColor}
  |{kind:'dot'|'ring'|'plate';x:number;y:number;r:number;c:ShapeColor}
  |{kind:'box';x:number;y:number;w:number;h:number;c:ShapeColor}
  |{kind:'arc';from:[number,number];via:[number,number];to:[number,number];w:number;c:ShapeColor};
export function figure(name:string,t?:number):Shape[]|null;
export function bodyMap(groups:string[]):Shape[];
export function trainingReminders(settings:{days:number[];time:number},sessions:Session[],now?:number,weeks?:number):number[];
export function measureReminder(every:number,measures:Measure[],time:number,now?:number):number|null;
export const MAX_MINUTES:number;
export const MAX_KM:number;
export function usesMinutes(e:{timed:boolean;group:string}):boolean;
export function minutesText(seconds:number):string;
export function minutesToSeconds(text:string):number;
