import clsx from 'clsx'
import { Dropdown } from 'etudes'
import { useState } from 'react'

import $$ExpandIcon from '../assets/expand-icon.svg?raw'
import { Frame } from '../components/Frame.js'

export function DropdownDemo() {
  const [selection, setSelection] = useState<Dropdown.Selection>([])
  const [isCollapsed, setIsCollapsed] = useState(true)
  const items = [1, 2]

  return (
    <Frame
      options={[
        ['shouldCollapseOnSelect: true', 'shouldCollapseOnSelect: false'],
        ['isInverted: false', 'isInverted: true'],
        ['isSelectionTogglable: false', 'isSelectionTogglable: true'],
        ['layout: list', 'layout: grid'],
        ['maxVisibleItems: -1', 'maxVisibleItems: 1'],
        ['orientation: vertical', 'orientation: horizontal'],
        ['selectionMode: single', 'selectionMode: multiple', 'selectionMode: none'],
      ]}
      title='Dropdown'
      onReset={() => {
        setSelection([])
        setIsCollapsed(true)
      }}
    >
      {({ layout, maxVisibleItems, orientation, selectionMode, isInverted, isSelectionTogglable, shouldCollapseOnSelect }, toast) => (
        <Dropdown
          className={clsx('relative text-base', {
            'h-24 w-32': orientation === 'horizontal',
            'h-9 w-44': orientation === 'vertical',
            'mb-24': orientation === 'vertical' && isInverted === 'false',
            'mt-24': orientation === 'vertical' && isInverted === 'true',
          })}
          key={`${orientation}-${isInverted}`}
          itemLength={36}
          label={t => {
            if (t.length > 0) return `${items[t[0]]}`

            switch (orientation) {
              case 'horizontal':
                return isInverted === 'true' ? 'Dropleft' : 'Dropright'
              default:
                return isInverted === 'true' ? 'Dropup' : 'Dropdown'
            }
          }}
          layout={layout as any}
          maxVisibleItems={Number(maxVisibleItems)}
          numSegments={2}
          orientation={orientation as any}
          selection={selection}
          selectionMode={selectionMode as any}
          isCollapsed={isCollapsed}
          isInverted={isInverted === 'true'}
          isSelectionTogglable={isSelectionTogglable === 'true'}
          shouldCollapseOnSelect={shouldCollapseOnSelect === 'true'}
          onActivateAt={index => toast(`<${Date.now()}>Activated Item ${index + 1}`)}
          onCollapse={() => setIsCollapsed(true)}
          onExpand={() => setIsCollapsed(false)}
          onSelectionChange={setSelection}
        >
          <Dropdown.Toggle className='ia flex items-center justify-between border border-dark px-3'/>
          <Dropdown.ExpandIcon
            className={clsx('flex size-5 items-center justify-center transition-transform', {
              'data-expanded:rotate-180': orientation === 'vertical' && isInverted === 'false',
              '-rotate-90 data-expanded:rotate-90': orientation === 'horizontal' && isInverted === 'false',
              'rotate-180 data-expanded:rotate-0': orientation === 'vertical' && isInverted === 'true',
              'rotate-90 data-expanded:-rotate-90': orientation === 'horizontal' && isInverted === 'true',
            })}
            dangerouslySetInnerHTML={{ __html: $$ExpandIcon }}
          />
          <Dropdown.Collection
            className={clsx({
              'transition-[height]': orientation === 'vertical',
              'transition-[width]': orientation === 'horizontal',
            })}
          />
          <Dropdown.Content>
            {items.map(item => (
              <span key={item}>{item}</span>
            ))}
          </Dropdown.Content>
          <Dropdown.Item className='ia flex items-center justify-start border border-dark px-3 data-active:bg-dark data-active:text-light'/>
        </Dropdown>
      )}
    </Frame>
  )
}
