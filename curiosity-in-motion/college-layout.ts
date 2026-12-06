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

export { collegeCategories, collegeRepository, collegeRevision } from './college-evidence'
