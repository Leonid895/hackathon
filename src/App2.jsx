import './App.css';

const NAV_LINKS = [
    {label: "Главная", href: "#home"},
    {label: "О движении", href: "#about"},
    {label: "Мероприятия", href: "#events"},
    {label: "Контакты", href: "#contacts"},
]

const SPECIALISTS = [
    {id: 1, name: "Иван Иванов", role: "Инженер-строитель", photo: ''},
    {id: 2, name: "Иван Иванов", role: "Инженер-строитель", photo: ''},
    {id: 3, name: "Иван Иванов", role: "Инженер-строитель", photo: ''},
    {id: 4, name: "Иван Иванов", role: "Инженер-строитель", photo: ''},
]

export default function app() {
    return (
        <div className="page">
            <header className="header">
                <div className="container header__inner">
                    <a href="#home" className='logo'>
                        ППК &quot;ВСК&quot;
                    </a>

                    <nav className='nav'>
                        {NAV_LINKS.map((link) => (
                            <a key={link.label} href={link.href} className='nav__link'>
                                {link.label}
                            </a>
                        ))}
                    </nav>

                    <a href="#contacts" className='header__action'>
                        Написать
                    </a>
                </div>
            </header>
        </div>
    )
}
