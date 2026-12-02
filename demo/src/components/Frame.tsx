import clsx from 'clsx'
import { Button, Conditional, OptionButton, Repeat } from 'etudes'
import { type PropsWithChildren, type ReactNode, useState } from 'react'

type RenderFunction = (selectedOptions: Record<string, string>, toast: (feedback: string) => void) => ReactNode

type Props = {
  alignment?: 'center' | 'end' | 'start'
  children: ReactNode | RenderFunction
  options?: string[][]
  title: string
  usesMaxHeight?: boolean
  onReset?: () => void
}

export function Frame({
  alignment = 'center',
  children,
  options = [],
  title,
  usesMaxHeight = false,
  onReset,
}: Props) {
  const [selectedOptions, setSelectedOptions] = useState<string[]>(options.map(o => o[0]))
  const [feedback, toast] = useState('')

  const reset = () => {
    setSelectedOptions(options.map(o => o[0]))
    onReset?.()
  }

  return (
    <div
      className={clsx('flex min-h-40 flex-col text-dark', {
        'h-80': usesMaxHeight,
        'max-h-80': !usesMaxHeight,
      })}
    >
      <FrameHeader options={options} reset={reset} title={title} onReset={onReset}/>
      <div className='gb border-current/40 relative flex flex-1 flex-col overflow-hidden rounded-b-md border border-t-0'>
        <FrameOptions options={options} selectedOptions={selectedOptions} setSelectedOptions={setSelectedOptions}/>
        <FrameBody alignment={alignment}>
          {typeof children === 'function' ? (
            <FrameContent
              selectedOptions={Object.fromEntries(selectedOptions.map(t => t.split(': ')))}
              toast={toast}
              render={children}
            />
          ) : children}
        </FrameBody>
        <FrameFooter feedback={feedback}/>
      </div>
    </div>
  )
}

function FrameHeader({ options, reset, title, onReset }: any) {
  return (
    <div className='text-light bg-dark text-sm flex w-full justify-between overflow-hidden rounded-t-md px-3 py-1'>
      <h2>{title}</h2>
      <Conditional if={options.length > 0 || !!onReset}>
        <Button className='hover:text-white transition-colors' action={reset}>Reset</Button>
      </Conditional>
    </div>
  )
}

function FrameFooter({ feedback }: any) {
  return (
    <div className='absolute bottom-0 h-6 w-full'>
      <Conditional if={!!feedback}>
        <div
          className='animate-fade bg-light/20 vb border-current/40 flex h-full items-center justify-center truncate border-t px-3 text-center text-sm'
          key={feedback}
        >
          {feedback.replace(/^<[0-9]+>/, '')}
        </div>
      </Conditional>
    </div>
  )
}

function FrameOptions({ options, selectedOptions, setSelectedOptions }: any) {
  return (
    <Conditional if={options.length > 0}>
      <div className='flex flex-wrap items-center justify-start gap-1 p-2'>
        <Repeat count={options.length}>
          {i => (
            <OptionButton
              className='border-current/40 flex h-6 grow items-center justify-center rounded-md border px-2 text-xs hover:text-light hover:border-dark hover:bg-dark transition-colors'
              index={options[i].indexOf(selectedOptions[i])}
              options={options[i]}
              onChange={t => setSelectedOptions((prev: any) => [...prev.slice(0, i), t, ...prev.slice(i + 1)])}
            />
          )}
        </Repeat>
      </div>
    </Conditional>
  )
}

function FrameBody({ alignment, children }: PropsWithChildren<any>) {
  return (
    <div
      className={clsx('os flex flex-1 items-center p-3', {
        'justify-center': alignment === 'center',
        'justify-end': alignment === 'end',
        'justify-start': alignment === 'start',
      })}
    >
      {children}
    </div>
  )
}

function FrameContent({ selectedOptions, toast, render }: any) {
  return render(selectedOptions, toast)
}
