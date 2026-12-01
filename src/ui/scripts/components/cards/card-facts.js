import PropTypes from 'prop-types'
import { createElement as h } from 'react'

import formatDuration from '../../utils/format-duration.js'
import formatNumber from '../../utils/format-number.js'
import pluralize from '../../utils/pluralize.js'

import ChangeBadge from '../change-badge.js'
import Headline from '../headline.js'
import IconNavigation from '../icons/icon-navigation.js'
import PresentationValueUnit from '../presentations/presentation-value-unit.js'
import TextBadge from '../text-badge.js'

const Presentation = (props) => {
  return h(
    'div',
    { className: 'facts__card' },
    h(
      'div',
      { className: 'facts__header' },
      h(
        'div',
        { className: 'facts__titleWrap' },
        h(
          'span',
          { className: 'facts__iconWrap' },
          h(IconNavigation, { name: props.icon || 'views', className: 'facts__icon' }),
        ),
        h(
          Headline,
          {
            type: 'h2',
            size: 'small',
            className: 'facts__top',
            spacing: false,
          },
          props.headline,
        ),
      ),
      props.addition != null &&
        h(
          'div',
          {
            className: 'facts__right',
          },
          props.addition,
        ),
    ),
    h(
      'div',
      {
        className: 'facts__left',
        title: props.title,
      },
      h(PresentationValueUnit, {
        value: props.value,
        unit: props.unit,
      }),
    ),
  )
}

const CardFacts = (props) => {
  const { value } = props.hook(...props.hookArgs)

  const { activeVisitors, averageViews, averageDuration, viewsToday, viewsMonth, viewsYear } = value

  return h(
    'div',
    {
      className: 'facts',
    },
    h(Presentation, {
      icon: 'visitors',
      headline: 'Active visitors',
      value: activeVisitors,
      unit: pluralize(['visitors', 'visitor', 'visitors'], activeVisitors),
      addition: h(TextBadge, { type: 'positive', value: 'Live', isLive: true }),
    }),
    h(Presentation, {
      icon: 'views',
      headline: 'Average views',
      value: formatNumber(averageViews.count),
      unit: 'per day',
      title: `An average of ${averageViews.count} views per day during the last 14 days`,
      addition: h(ChangeBadge, { value: averageViews.change ?? 0 }),
    }),
    h(Presentation, {
      icon: 'durations',
      headline: 'Average duration',
      value: formatDuration(averageDuration.count).value,
      unit: formatDuration(averageDuration.count).unit,
      title: `An average visit duration of ${formatDuration(averageDuration.count).value}${formatDuration(averageDuration.count).unit} per day during the last 14 days`,
      addition: h(ChangeBadge, { value: averageDuration.change ?? 0 }),
    }),
    h(Presentation, {
      icon: 'calendar',
      headline: 'Views today',
      value: formatNumber(viewsToday),
      unit: pluralize(['views', 'view', 'views'], viewsToday),
    }),
    h(Presentation, {
      icon: 'calendar',
      headline: 'Views this month',
      value: formatNumber(viewsMonth),
      unit: pluralize(['views', 'view', 'views'], viewsMonth),
    }),
    h(Presentation, {
      icon: 'calendar',
      headline: 'Views this year',
      value: formatNumber(viewsYear),
      unit: pluralize(['views', 'view', 'views'], viewsYear),
    }),
  )
}

CardFacts.propTypes = {
  hook: PropTypes.func.isRequired,
  hookArgs: PropTypes.array.isRequired,
}

export default CardFacts
