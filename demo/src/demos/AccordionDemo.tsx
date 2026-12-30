import clsx from 'clsx'
import { Accordion } from 'etudes'
import { useState } from 'react'

import $$ExpandIcon from '../assets/expand-icon.svg?raw'
import { Frame } from '../components/Frame.js'

type Section = {
  items: string[]
} & Accordion.SectionConfig

export function AccordionDemo() {
  const [expandedSectionIndices, setExpandedSectionIndices] = useState<number[]>([])
  const [selection, setSelection] = useState<Accordion.Selection>([])

  const sections: Section[] = [{
    items: ['1', '2', '3'],
    label: 'A',
    layout: 'grid',
    numSegments: 3,
    isSelectionTogglable: true,
  }, {
    items: ['1', '2', '3'],
    label: 'B',
    maxVisible: 2,
  }, {
    items: ['1', '2', '3'],
    label: 'C',
  }]

  return (
    <Frame
      alignment='start'
      options={[
        ['shouldAutoCollapse: true', 'shouldAutoCollapse: false'],
        ['orientation: vertical', 'orientation: horizontal'],
        ['selectionMode: single', 'selectionMode: multiple', 'selectionMode: none'],
      ]}
      title='Accordion'
      usesMaxHeight={true}
      onReset={() => {
        setExpandedSectionIndices([])
        setSelection([])
      }}
    >
      {({ orientation, selectionMode, shouldAutoCollapse }, toast) => (
        <Accordion
          className={clsx({
            'h-44': orientation === 'horizontal',
            'self-start mx-auto w-44': orientation === 'vertical',
          })}
          key={orientation}
          expandedSectionIndices={expandedSectionIndices}
          orientation={orientation as any}
          selection={selection}
          selectionMode={selectionMode as any}
          shouldAutoCollapse={shouldAutoCollapse === 'true'}
          onActivateAt={(itemIndex, sectionIndex) => toast(`<${Date.now()}>Activated ${String.fromCharCode(65 + sectionIndex)}${itemIndex + 1}`)}
          onExpandedSectionsChange={setExpandedSectionIndices}
          onSelectionChange={setSelection}
        >
          <Accordion.Header
            className={clsx('ia border-dark flex h-9 items-center justify-between gap-3 border px-3 text-base', {
              'h-9': orientation === 'vertical',
            })}
          />
          <Accordion.ExpandIcon
            className={clsx('flex size-5 items-center justify-center transition-transform', {
              'data-expanded:rotate-180': orientation === 'vertical',
              '-rotate-90 data-expanded:rotate-90': orientation === 'horizontal',
            })}
            dangerouslySetInnerHTML={{ __html: $$ExpandIcon }}
          />
          <Accordion.Content>
            {sections.map(({ items, ...section }) => (
              <Accordion.Section
                className={clsx({
                  'transition-[height]': orientation === 'vertical',
                  'transition-[width]': orientation === 'horizontal',
                })}
                key={`${section.label}`}
                itemLength={36}
                {...section}
              >
                {items.map(item => (
                  <span key={item}>{item}</span>
                ))}
              </Accordion.Section>
            ))}
          </Accordion.Content>
          <Accordion.Item className='ia flex items-center justify-start border border-dark px-3 text-base data-active:bg-dark data-active:text-light'/>
        </Accordion>
      )}
    </Frame>
  )
}
