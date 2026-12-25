// Дата приходит с бэка в формате YYYY-MM-DD..., показываем как DD.MM.YYYY.
export const formatDate = (value) => {
    if (!value) return ''
    const [year, month, day] = String(value).slice(0, 10).split('-')
    return day && month && year ? `${day}.${month}.${year}` : value
}

// Для отображения "—", если даты нет.
export const formatDateOrDash = (value) => formatDate(value) || '—'