import type { SocialBriefAttachment } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { FIELD_LABEL_CLASS, HINT_TEXT_CLASS, LINK_CLASS } from '../ui/cl-controls';

export function BriefAttachments({ attachments }: { attachments: readonly SocialBriefAttachment[] }) {
  const t = useT();

  return (
    <div data-testid="brief-attachments" className="flex flex-col gap-1">
      <span className={FIELD_LABEL_CLASS}>{t('brief.field.attachments')}</span>
      {attachments.length === 0 ? (
        <p className={HINT_TEXT_CLASS}>{t('brief.attachments.none')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {attachments.map((attachment) => (
            <li key={attachment.url} className="truncate">
              <a href={attachment.url} target="_blank" rel="noreferrer" className={LINK_CLASS}>
                {attachment.name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
