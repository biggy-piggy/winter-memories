import { useState } from 'react'
import { Share, Smartphone, X } from 'lucide-react'
import { Button } from '../ui'
import { device, isStandalone } from '../platform/install.web'
export function InstallGuide() {
  const [show, setShow] = useState(false)
  if (isStandalone()) return null
  const platform = device()
  return (
    <div>
      <Button
        label="На домашний экран"
        icon={Smartphone}
        variant="ghost"
        onPress={() => setShow(!show)}
      />
      {platform === 'apple' && (
        <div className="muted" style={{ marginBottom: 8 }}>
          В Safari и с иконки коллекции хранятся отдельно. Если планируете запускать с иконки, добавьте
          приложение до первого свайпа.
        </div>
      )}
      {show && (
        <div className="field" role="region" aria-label="Установка">
          <div className="row between">
            <strong>Winter Memories</strong>
            <Button
              icon={X}
              variant="ghost"
              iconOnly
              label="Закрыть подсказку"
              onPress={() => setShow(false)}
            />
          </div>
          {platform === 'apple' ? (
            <p>
              В Safari нажмите <Share size={16} /> «Поделиться» → «На экран „Домой“». Включите «Открыть
              как веб-приложение», если есть такой переключатель, и нажмите «Добавить».
            </p>
          ) : platform === 'android' ? (
            <p>
              В меню Chrome ⋮ выберите «Установить и создать ярлык» → «Установить» или «Добавить на
              главный экран».
            </p>
          ) : (
            <p>
              Откройте эту страницу в Safari на iPhone или iPad и выберите «Поделиться» → «На экран
              „Домой“». В Chrome на Android выберите в меню «Установить».
            </p>
          )}
          <p style={{ marginTop: 8 }}>
            Данные хранятся на этом устройстве. Очистка данных сайта может удалить коллекцию.
          </p>
        </div>
      )}
    </div>
  )
}
