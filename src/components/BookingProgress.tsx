type BookingProgressProps = {
  currentStep: number
}

const steps = [
  'Service',
  'Doctor',
  'Date',
  'Time',
  'Review',
  'Confirmed',
]

export default function BookingProgress({
  currentStep,
}: BookingProgressProps) {
  return (
    <nav aria-label="Booking progress" className="mb-6">
      <ol className="grid grid-cols-6 gap-1 sm:gap-2">
        {steps.map((label, index) => {
          const number = index + 1
          const completed = number < currentStep
          const current = number === currentStep

          return (
            <li key={label} className="min-w-0 text-center">
              <div
                className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition sm:h-9 sm:w-9 ${
                  completed || current
                    ? 'bg-[#A44829] text-white'
                    : 'border border-[#CABFAA] bg-white text-[#57606D]'
                }`}
                aria-current={current ? 'step' : undefined}
              >
                {completed ? '✓' : number}
              </div>

              <p
                className={`mt-1.5 truncate text-[10px] font-semibold sm:text-xs ${
                  current ? 'text-[#A44829]' : 'text-[#57606D]'
                }`}
              >
                {label}
              </p>
            </li>
          )
        })}
      </ol>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#D5E6E4]">
        <div
          className="h-full rounded-full bg-[#A44829] transition-all duration-300"
          style={{ width: `${((currentStep - 1) / 5) * 100}%` }}
        />
      </div>
    </nav>
  )
}
