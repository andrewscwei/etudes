import { PageIndicator } from 'etudes'
import { useState } from 'react'

import { Frame } from '../components/Frame.js'

export function PageIndicatorDemo() {
  const [index, setIndex] = useState(0)

  return (
    <Frame
      options={[
        ['orientation: horizontal', 'orientation: vertical'],
        ['maxVisible: 5', 'maxVisible: 10'],
      ]}
      title='PageIndicator'
    >
      {({ maxVisible, orientation }, toast) => (
        <PageIndicator
          key={orientation}
          count={20}
          index={index}
          maxVisible={Number(maxVisible)}
          orientation={orientation as any}
          onChange={idx => {
            setIndex(idx)
            toast(`Activated index ${idx}`)
          }}
        >
          <PageIndicator.Content
            className='transition-transform'
          />
          <PageIndicator.Button
            className='group'
          />
          <PageIndicator.Indicator
            className='border border-dark group-hover:bg-black transition-[width,height,background-color] data-active:bg-black'
          />
        </PageIndicator>
      )}
    </Frame>
  )
}
