import clsx from 'clsx'
import { Each, MasonryGrid } from 'etudes'
import { type PropsWithChildren } from 'react'

import { Frame } from '../components/Frame.js'

const GridItem = ({
  className,
  children,
  onClick,
}: PropsWithChildren<{
  className?: string
  onClick: () => void
}>) => {
  return (
    <button className={clsx(className, 'border-dark flex items-center justify-center border text-base transition-opacity hover:opacity-60')} onClick={onClick}>
      {children}
    </button>
  )
}

const items = [...new Array(100)].map(() => ({
  length: Math.floor(Math.random() * 6) + 1,
  span: Math.floor(Math.random() * 1) + 1,
}))

export function MasonryGridDemo() {
  return (
    <Frame
      alignment='start'
      options={[
        ['isReversed: false', 'isReversed: true'],
        ['orientation: vertical', 'orientation: horizontal'],
      ]}
      title='MasonryGrid'
      usesMaxHeight={true}
    >
      {({ orientation, isReversed }, toast) => (
        <MasonryGrid
          className={clsx('relative self-start', {
            'h-full': orientation === 'horizontal',
            'w-full': orientation === 'vertical',
          })}
          key={orientation}
          horizontalSpacing={12}
          lanes={4}
          orientation={orientation as MasonryGrid.Orientation}
          verticalSpacing={12}
          isReversed={isReversed === 'true'}
        >
          <Each in={items}>
            {(val, idx) => (
              <GridItem
                className={clsx({
                  'h-12': orientation === 'vertical' ? val.length === 2 : undefined,
                  'h-16': orientation === 'vertical' ? val.length === 3 : undefined,
                  'h-24': orientation === 'vertical' ? val.length === 4 : undefined,
                  'h-28': orientation === 'vertical' ? val.length === 5 : undefined,
                  'h-32': orientation === 'vertical' ? val.length === 6 : undefined,
                  'h-8': orientation === 'vertical' ? val.length === 1 : undefined,
                  'span-1': val.span === 1,
                  'span-2': val.span === 2,
                  'span-3': val.span === 3,
                  'span-4': val.span === 4,
                  'span-5': val.span === 5,
                  'span-6': val.span === 6,
                  'w-12': orientation === 'horizontal' ? val.length === 2 : undefined,
                  'w-16': orientation === 'horizontal' ? val.length === 3 : undefined,
                  'w-24': orientation === 'horizontal' ? val.length === 4 : undefined,
                  'w-28': orientation === 'horizontal' ? val.length === 5 : undefined,
                  'w-32': orientation === 'horizontal' ? val.length === 6 : undefined,
                  'w-8': orientation === 'horizontal' ? val.length === 1 : undefined,
                })}
                onClick={() => toast(`<${Date.now()}>Clicked Item ${idx + 1}`)}
              >
                {idx + 1}
              </GridItem>
            )}
          </Each>
        </MasonryGrid>
      )}
    </Frame>
  )
}
