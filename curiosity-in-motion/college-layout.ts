import { ease } from '../interaction-lab/physics'

export const collegeSeats = {
  desktop: [[.12,.385],[.12,.627],[.88,.385],[.88,.627]],
  mobile: [[.25,.635],[.75,.635],[.25,.723],[.75,.723]],
} as const

const dispersed = {
  desktop: [[.21,.36],[.39,.76],[.75,.33],[.84,.7]],
  mobile: [[.18,.35],[.72,.30],[.25,.69],[.81,.71]],
} as const

export function collegeBranchPose(index: number, mobile: boolean, college: number) {
  const layout=mobile?'mobile':'desktop'
  const [x,y]=dispersed[layout][index], [tx,ty]=collegeSeats[layout][index]
  const travel=ease((college-.34-index*.027)/.44)
  return [x+(tx-x)*travel,y+(ty-y)*travel,travel] as const
}

export const collegeCategories = [
  { id:'timetable', name:'Timetable', title:'Timetable and subject metadata', detail:'Express joins MongoDB timetable slots to subject metadata. The React timetable displayed the seeded week.', caption:'Local timetable · synthetic data', file:'server/routes/timetable.ts' },
  { id:'attendance', name:'Attendance', title:'Session-scoped attendance', detail:'The history endpoint uses the student session and class section. The tracker displayed the seeded attendance.', caption:'Local student attendance · synthetic data', file:'server/routes/attendance.ts' },
  { id:'subjects', name:'Subjects', title:'Subject data and editing', detail:'The subjects API read MongoDB. Changes in this day editor are held in browser state for the session.', caption:'Local Edit Subjects dialog', file:'client/src/components/attendance/attendance-manager.tsx' },
  { id:'notifications', name:'Notifications', title:'Sample notification flow', detail:'The signed-in UI displayed API sample items. Delivery and persistence remain unverified.', caption:'Local notifications · sample data', file:'server/routes/notifications.ts' },
] as const

export const collegeRevision = '2d6b7dc902c587869f417df3de12c871f57e49fa'
export const collegeRepository = 'https://github.com/farhanisthis/SmartCollege'
