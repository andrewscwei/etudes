import clsx from 'clsx'
import { Collection } from 'etudes'
import { useState } from 'react'

import { Frame } from '../components/Frame.js'

export function CollectionDemo() {
  const items = [...new Array(100)].map((_, i) => `${i + 1}`)
  const [collectionSelection, setCollectionSelection] = useState<Collection.Selection>([])

  return (
    <Frame
      alignment='start'
      options={[
        ['isSelectionTogglable: false', 'isSelectionTogglable: true'],
        ['layout: list', 'layout: grid'],
        ['orientation: vertical', 'orientation: horizontal'],
        ['selectionMode: none', 'selectionMode: single', 'selectionMode: multiple'],
      ]}
      title='Collection'
      usesMaxHeight={true}
      onReset={() => setCollectionSelection([])}
    >
      {({ layout, orientation, selectionMode, isSelectionTogglable }, toast) => (
        <Collection
          className={clsx('self-start', {
            'h-full': orientation === 'horizontal',
            'w-full': orientation === 'vertical',
          })}
          key={orientation}
          itemLength={orientation === 'vertical' ? 40 : 64}
          itemPadding={12}
          layout={layout as Collection.Layout}
          numSegments={3}
          orientation={orientation as Collection.Orientation}
          selection={collectionSelection}
          selectionMode={selectionMode as Collection.SelectionMode}
          isSelectionTogglable={isSelectionTogglable === 'true'}
          onActivateAt={index => toast(`<${Date.now()}>Activated Item ${index + 1}`)}
          onSelectionChange={setCollectionSelection}
        >
          <Collection.Content>
            {items.map(item => (
              <span key={item}>{item}</span>
            ))}
          </Collection.Content>
          <Collection.Item className='ia flex items-center justify-center border border-dark text-base data-active:bg-dark data-active:text-light'/>
        </Collection>
      )}
    </Frame>
  )
}
