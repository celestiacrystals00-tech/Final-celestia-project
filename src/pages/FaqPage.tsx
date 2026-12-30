import { FaqList } from '../components/FaqList';
import { PageHead } from '../components/PageHead';
import { useI18n } from '../context/I18nContext';

export function FaqPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHead eyebrow={t.faq.eyebrow} title={t.faq.title} />
      <div className="mx-auto max-w-3xl px-5 pt-8">
        <FaqList />
      </div>
    </>
  );
}
