# Развёртывание Beauty CRM

Для локальной разработки с одним PostgreSQL остаётся обычный `docker-compose.yml`; см. [настройку](setup.md). Продакшен-конфигурация отдельная: Caddy с HTTPS → Next.js и NestJS → PostgreSQL 16. База и API не публикуют порты в интернет. Браузер ходит в API по тому же origin через `/backend`; Next.js обращается к API по внутренней сети Docker. `/backend/health` проверяет процесс, `/backend/ready` — доступность БД и применение миграций релиза.

## Первый запуск

1. Установить Docker с Compose v2 на Linux-хосте. Направить DNS домена (например, `crm.example.com`) на этот хост, открыть входящие TCP 80/443 для Caddy. Порты 3000/3001/5432 открывать не нужно.
2. Создать файл `.env.production` из шаблона, ограничить доступ к нему (`chmod 600`). Указать `APP_HOST` без схемы, пути и порта. Сгенерировать независимые значения `POSTGRES_PASSWORD` и `JWT_SECRET`, например, дважды запустив `openssl rand -hex 32`. Использовать URL-безопасный пароль БД, поскольку он подставляется в `DATABASE_URL`. Не коммитить файл/секреты и не сохранять развёрнутый вывод `docker compose config` в логах.
3. Указать в `IMAGE_TAG` SHA релиза для различения локально собранных образов. Использовать постоянное имя compose-проекта на всех обновлениях.

```bash
cp .env.production.example .env.production
chmod 600 .env.production
# Заполнить APP_HOST, секреты и IMAGE_TAG, затем:
dc() { docker compose --env-file .env.production -p beauty-crm-prod -f docker-compose.prod.yml "$@"; }
dc config --quiet
dc build api web
dc up -d --wait --wait-timeout 180
dc ps -a
curl --fail https://crm.example.com/backend/health
curl --fail https://crm.example.com/backend/ready
curl --fail --head https://crm.example.com/
```

Контейнер `migrate` одноразовый: `Exited (0)` нормально. API не запускается, пока миграции не применены, а Next.js и Caddy дожидаются готовности сервисов. Логи: `dc logs --tail 100 migrate api web proxy`. После запуска проверить регистрацию/вход, обновление cookie-сессии, публикацию фото и публичную запись по [ручному чек-листу](runbook.md). Не запускать `prisma:seed`: он удаляет имеющиеся записи. Для проверки локального TLS можно задать `APP_HOST=localhost`, использовать свободные 80/443 и доверять локальному CA Caddy только на тестовом компьютере.

Backend получает `CORS_ORIGINS=https://<APP_HOST>` для CORS и CSRF. Для альтернативной схемы деплоя это список точных HTTPS-origin через запятую, без пути и завершающего слеша. `APP_ORIGIN` определяет внешний origin для SSR-обновления сессии и редиректов. Auth cookies выставляются как Secure в режиме production. Compose доверяет только одному промежуточному узлу; Caddy передаёт API адрес своего входящего соединения, а не заголовок клиента. Не публикуйте порт API при включённом TRUST_SINGLE_PROXY. До появления общего хранилища лимитов не запускайте больше одной реплики API. Изменение домена/протокола требует нового входа клиентов.

## Обновление, бэкап и восстановление

Перед миграцией сохранить **БД и файлы одним комплектом**, а также текущую ревизию и `IMAGE_TAG`. Для согласованного снимка остановить запись на время бэкапа (например, в запланированное окно остановить proxy, web и api). Пример для Bash, выполняется на сервере:

```bash
set -e
umask 077
backup_dir="backup-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir "$backup_dir"
dc stop proxy web api
trap 'dc start api web proxy' EXIT
dc exec -T postgres pg_dump -U beauty_crm -Fc beauty_crm > "$backup_dir/db.dump"
dc run --rm --no-deps -T api tar -C /app/uploads -czf - . > "$backup_dir/uploads.tgz"
dc exec -T postgres pg_restore --list < "$backup_dir/db.dump" >/dev/null
tar -tzf "$backup_dir/uploads.tgz" >/dev/null
dc start api web proxy
trap - EXIT
```

Хранить копии за пределами хоста с шифрованием и ограниченным доступом: они содержат персональные данные. При обновлении собрать образы нового релиза и повторить `dc up -d --wait --wait-timeout 180`; новые контейнеры выполнят `prisma migrate deploy`. Зафиксировать результат smoke-проверок.

**Откат:** откатить код и `IMAGE_TAG` к прошлому релизу, если схема совместима. Prisma не выполняет автоматических down-миграций. При несовместимой схеме восстановить согласованные БД и uploads из комплекта, сделанного до релиза. Сначала проверить процедуру в изолированном контуре: запустить только `postgres` с другим именем Compose-проекта, восстановить в пустую БД через `pg_restore -U beauty_crm -d beauty_crm --no-owner --exit-on-error`, восстановить архив через `dc run --rm --no-deps -T api tar -C /app/uploads -xzf -`, затем поднять прежний релиз и проверить целостность. Никогда не использовать `docker compose down -v` для обновления.

## Проверки CI

GitHub Actions запускает lint, проверку типов и сборку API и web. Бэкенд дополнительно проходит unit- и e2e-тесты на отдельной PostgreSQL с применёнными миграциями, без демо-сида. CI не развёртывает production и не требует его секретов.
