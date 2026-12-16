import Access from './Access';

export default async function Login({searchParams}) {
  return <Access register={(await searchParams).mode === 'register'}/>;
}
