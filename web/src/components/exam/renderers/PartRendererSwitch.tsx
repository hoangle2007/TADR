import React from 'react';
import { DialogueMatchingRenderer } from './DialogueMatchingRenderer';
import { FormListeningRenderer } from './FormListeningRenderer';
import { GuidedWritingRenderer } from './GuidedWritingRenderer';
import { InfoTransferRenderer } from './InfoTransferRenderer';
import { McqListRenderer } from './McqListRenderer';
import { NoticesMatchingRenderer } from './NoticesMatchingRenderer';
import { OpenClozeRenderer } from './OpenClozeRenderer';
import { SplitClozeRenderer } from './SplitClozeRenderer';
import { SplitReadingRenderer } from './SplitReadingRenderer';
import { WordCompletionRenderer } from './WordCompletionRenderer';
import type { PartRendererProps } from './rendererTypes';

export const PartRendererSwitch: React.FC<PartRendererProps> = (props) => {
  switch (props.part.layout_type) {
    case 'notices_matching':
      return <NoticesMatchingRenderer {...props} />;
    case 'dialogue_matching':
      return <DialogueMatchingRenderer {...props} />;
    case 'split_reading':
      return <SplitReadingRenderer {...props} />;
    case 'split_cloze':
      return <SplitClozeRenderer {...props} />;
    case 'word_completion_list':
      return <WordCompletionRenderer {...props} />;
    case 'inline_open_cloze':
      return <OpenClozeRenderer {...props} />;
    case 'split_info_transfer':
      return <InfoTransferRenderer {...props} />;
    case 'form_listening':
      return <FormListeningRenderer {...props} />;
    case 'guided_writing':
      return <GuidedWritingRenderer {...props} />;
    case 'picture_listening':
    case 'mcq_list':
    default:
      return <McqListRenderer {...props} />;
  }
};
