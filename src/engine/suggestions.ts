import type { MetricSuggestion } from './types'

// Other metrics worth pulling in — surfaced in the Import view so the dashboard
// can grow with you. Each names where the data actually comes from, so there are
// no dead ends: everything here is recordable on an Apple Watch / iPhone, a
// smart scale, or a 5-second manual log.
export const SUGGESTIONS: MetricSuggestion[] = [
  {
    name: 'Wrist temperature (sleeping)',
    pillar: 'sleep',
    source: 'Apple Health',
    why: 'A nightly baseline deviation is one of the earliest signals of oncoming illness — and tracks menstrual cycles. Series 8+ / Ultra record it automatically.',
  },
  {
    name: 'Respiratory rate (sleeping)',
    pillar: 'heart',
    source: 'Apple Health',
    why: 'Breaths per minute overnight. Stable 12–20 is normal; a jump often precedes feeling sick by a day, making it a great early-warning vital.',
  },
  {
    name: 'Heart-rate recovery',
    pillar: 'heart',
    source: 'Apple Health',
    why: 'How many bpm your heart drops in the first minute after a workout. A bigger drop means better fitness — a cleaner cardio signal than resting HR alone.',
  },
  {
    name: 'Cardio recovery / walking HR',
    pillar: 'heart',
    source: 'Apple Health',
    why: 'Average heart rate while walking. Trending down at the same pace is direct proof of improving aerobic fitness.',
  },
  {
    name: 'Walking steadiness & asymmetry',
    pillar: 'body',
    source: 'Apple Health',
    why: 'Gait quality metrics that flag fall risk and lower-body imbalance — quietly important if you train hard or are over ~50.',
  },
  {
    name: 'Headphone & environmental audio',
    pillar: 'body',
    source: 'Apple Health',
    why: 'Cumulative loud-sound exposure. Hearing damage is permanent and invisible until it is not; the Watch already logs the dose.',
  },
  {
    name: 'Workout frequency & type',
    pillar: 'activity',
    source: 'Apple Health',
    why: 'Sessions per week split by strength vs cardio. Catches the trap of lots of steps but zero resistance training.',
  },
  {
    name: 'Flights climbed',
    pillar: 'activity',
    source: 'Apple Health',
    why: 'A simple proxy for incidental intensity and lower-body work that flat-ground step counts miss.',
  },
  {
    name: 'Body fat % / lean mass',
    pillar: 'body',
    source: 'Manual / scale',
    why: 'A smart scale (Withings, etc.) writes these to Health. Far more honest than weight or BMI for tracking real body composition.',
  },
  {
    name: 'Protein & dietary energy',
    pillar: 'body',
    source: 'Manual / scale',
    why: 'If you log food (e.g. via a nutrition app that syncs to Health), protein hit and calorie balance close the loop between training and body composition.',
  },
  {
    name: 'First pickup after waking',
    pillar: 'focus',
    source: 'Screen Time',
    why: 'How soon you grab the phone on waking. Pushing it later protects morning mood and that first hour of attention.',
  },
  {
    name: 'Notifications received',
    pillar: 'focus',
    source: 'Screen Time',
    why: 'The interruption load. High counts predict fragmented focus even on days when total screen time looks reasonable.',
  },
]
