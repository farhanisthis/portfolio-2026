import { clamp, ease } from '../interaction-lab/physics'

export const clipmeEnd = .64
export const collegeStart = .69
export const collegeEnd = .84
export const finaleStart = .87
const playgroundShare = .49
const projectStart = .55
export const playgroundEnd = clipmeEnd*playgroundShare
export const fieldVisibility = (scroll: number) => 1-ease((scroll-playgroundEnd)/(clipmeEnd*projectStart-playgroundEnd))
export const projectProgress = (scroll: number) => clamp((scroll/clipmeEnd-projectStart)/(1-projectStart))
export const playgroundProgress = (scroll: number) => clamp(scroll/playgroundEnd)
export const collegeProgress = (scroll: number) => clamp((scroll-collegeStart)/(collegeEnd-collegeStart))
export const finaleProgress = (scroll: number) => clamp((scroll-finaleStart)/(1-finaleStart))
export const projectTitle = (progress: number) => ease((progress-.045)/.18)
export const projectArrival = (progress: number) => ease((progress-.75)/.17)
export const clipmeTech = {
  react: 'React renders the room and its clipboard controls.',
  nodejs: 'Node.js runs the server that connects the rooms and browser clients.',
  express: 'Express handles the room and clipboard API routes.',
} as const

export type ClipMeTech = keyof typeof clipmeTech

export function usesClipMeTechnology(id: string): id is ClipMeTech {
  return Object.hasOwn(clipmeTech,id)
}
