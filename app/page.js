import Landing from '@/components/Landing';
import DirectoryHome from '@/components/DirectoryHome';
// "/" and "/fr" show the simple landing page. Category pages (/categories/*) still render the business directory.
export default function Page({initialCategory=''}){return initialCategory?<DirectoryHome initialCategory={initialCategory}/>:<Landing/>}
