import {redirect} from 'next/navigation';
import {me} from '@/lib/auth';
export const metadata={title:"Super Admin Control Centre",robots:{index:false,follow:false,noarchive:true}};

export default async function AdminLayout({children}){
  const user=await me();
  if(user?.role!=='super')redirect('/login');
  return children;
}
