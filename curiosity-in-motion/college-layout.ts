import { ease } from '../interaction-lab/physics'

export const collegeSeats = {
  desktop: [[.192,.435],[.188,.668],[.81,.435],[.806,.668]],
  mobile: [[.218,.36],[.78,.36],[.218,.721],[.78,.721]],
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
  { id:'timetable', name:'Timetable', title:'A week at a glance', detail:'The timetable view reads scheduled classes from the timetable API and arranges them by day.', file:'client/src/components/timetable/timetable-display.tsx' },
  { id:'attendance', name:'Attendance', title:'Attendance in context', detail:'The attendance manager and student tracker provide separate views for managing and reviewing attendance.', file:'client/src/components/attendance/attendance-manager.tsx' },
  { id:'subjects', name:'Subjects', title:'A shared subject list', detail:'The subjects API returns the subject records used to organize the academic information.', file:'server/routes/subjects.ts' },
  { id:'notifications', name:'Notifications', title:'A notification area in the dashboard', detail:'The notification bell calls signed-in routes that currently return sample notifications and a role-based unread count.', file:'server/routes/notifications.ts' },
] as const

export const collegeRevision = '2d6b7dc902c587869f417df3de12c871f57e49fa'
export const collegeRepository = 'https://github.com/farhanisthis/SmartCollege'
