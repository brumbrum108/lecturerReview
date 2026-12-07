import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
export function NotFoundPage(){return <div className="py-24 text-center"><h1 className="text-5xl font-black">Không tìm thấy trang</h1><Link to="/"><Button className="mt-6">Về trang chủ</Button></Link></div>}
