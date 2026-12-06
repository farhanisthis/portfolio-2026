export const collegeCategories = [
  { id:'timetable', name:'Timetable', title:'Timetable and subject metadata', detail:'Express joins MongoDB timetable slots to subject metadata. The React timetable displayed the seeded week.', caption:'Local timetable · synthetic data', file:'server/routes/timetable.ts' },
  { id:'attendance', name:'Attendance', title:'Session-scoped attendance', detail:'The history endpoint uses the student session and class section. The tracker displayed the seeded attendance.', caption:'Local student attendance · synthetic data', file:'server/routes/attendance.ts' },
  { id:'subjects', name:'Subjects', title:'Subject data and editing', detail:'The subjects API read MongoDB. Changes in this day editor are held in browser state for the session.', caption:'Local Edit Subjects dialog', file:'client/src/components/attendance/attendance-manager.tsx' },
  { id:'notifications', name:'Notifications', title:'Sample notification flow', detail:'The signed-in UI displayed API sample items. Delivery and persistence remain unverified.', caption:'Local notifications · sample data', file:'server/routes/notifications.ts' },
] as const

export const collegeRevision = '2d6b7dc902c587869f417df3de12c871f57e49fa'
export const collegeRepository = 'https://github.com/farhanisthis/SmartCollege'
