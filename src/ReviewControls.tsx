import { studies, studyLabels } from './studies'
import type { Study } from './studies'

export default function ReviewControls({ study, change }: { study: Study; change: (next: Study) => void }) {
  return (
    <label className="review">
      <span>Visual study</span>
      <select aria-label="Visual study" value={study} onChange={(event) => change(event.currentTarget.value as Study)}>
        {studies.map((option) => <option key={option} value={option}>{studyLabels[option]}</option>)}
      </select>
    </label>
  )
}
